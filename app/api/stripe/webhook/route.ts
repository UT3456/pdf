import { NextRequest, NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { getStripe, PLAN_CREDITS, PLAN_NAMES } from '@/lib/stripe/server'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { Resend } from 'resend'
import type { Database, Plan } from '@/lib/supabase/types'
import type Stripe from 'stripe'

export const dynamic = 'force-dynamic'

function getResend() {
  return new Resend(process.env.RESEND_API_KEY)
}

function getSupabaseAdmin() {
  return createSupabaseClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

function planFromPriceId(priceId: string): Plan {
  const id = priceId.toLowerCase()
  if (id.includes('team')) return 'team'
  if (id.includes('pro')) return 'pro'
  if (id.includes('starter')) return 'starter'
  return 'free'
}

export async function POST(request: NextRequest) {
  const body = await request.text()
  const headersList = await headers()
  const sig = headersList.get('stripe-signature')

  if (!sig) {
    return NextResponse.json({ error: 'No signature' }, { status: 400 })
  }

  let event: Stripe.Event
  try {
    event = getStripe().webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!)
  } catch (err) {
    console.error('[Webhook] Signature verification failed:', err)
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }

  const supabase = getSupabaseAdmin()

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session
        const userId = session.metadata?.userId
        if (!userId || !session.subscription) break

        const subscription = await getStripe().subscriptions.retrieve(
          session.subscription as string,
          { expand: ['items.data.price'] }
        )
        const priceId = subscription.items.data[0]?.price?.id ?? ''
        const plan = planFromPriceId(priceId)
        const credits = PLAN_CREDITS[plan] ?? 10

        const periodEnd = subscription.items.data[0]?.current_period_end ?? 0

        await supabase.from('subscriptions').upsert({
          user_id: userId,
          stripe_subscription_id: subscription.id,
          stripe_customer_id: session.customer as string,
          plan,
          status: subscription.status,
          current_period_end: new Date(periodEnd * 1000).toISOString(),
        }, { onConflict: 'stripe_subscription_id' })

        await supabase.from('users').update({
          plan,
          credits_remaining: credits,
          credits_reset_at: new Date(periodEnd * 1000).toISOString(),
        }).eq('id', userId)

        const { data: user } = await supabase.from('users').select('email').eq('id', userId).single()
        if (user?.email) {
          await getResend().emails.send({
            from: 'ResumeForge AI <noreply@resumeforge.ai>',
            to: user.email,
            subject: `You're now on the ${PLAN_NAMES[plan]} plan!`,
            html: `<p>Your ${credits} monthly AI credits are ready. <a href="${process.env.NEXT_PUBLIC_APP_URL}/dashboard">Head to your dashboard</a> to start editing.</p>`,
          }).catch(console.error)
        }
        break
      }

      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription
        const customerId = subscription.customer as string

        const { data: sub } = await supabase
          .from('subscriptions')
          .select('user_id')
          .eq('stripe_customer_id', customerId)
          .single()

        if (!sub?.user_id) break

        const priceId = subscription.items.data[0]?.price?.id ?? ''
        const plan = planFromPriceId(priceId)
        const periodEnd = subscription.items.data[0]?.current_period_end ?? 0

        await supabase.from('subscriptions').update({
          status: subscription.status,
          plan,
          current_period_end: new Date(periodEnd * 1000).toISOString(),
        }).eq('stripe_subscription_id', subscription.id)

        await supabase.from('users').update({ plan }).eq('id', sub.user_id)
        break
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription
        const customerId = subscription.customer as string

        const { data: sub } = await supabase
          .from('subscriptions')
          .select('user_id')
          .eq('stripe_customer_id', customerId)
          .single()

        if (!sub?.user_id) break

        await supabase.from('subscriptions').update({
          status: 'canceled',
        }).eq('stripe_subscription_id', subscription.id)

        await supabase.from('users').update({
          plan: 'free',
          credits_remaining: 10,
        }).eq('id', sub.user_id)

        const { data: user } = await supabase.from('users').select('email').eq('id', sub.user_id).single()
        if (user?.email) {
          await getResend().emails.send({
            from: 'ResumeForge AI <noreply@resumeforge.ai>',
            to: user.email,
            subject: 'Your ResumeForge AI subscription has been canceled',
            html: `<p>Your subscription has been canceled. You've been moved to the free plan with 10 credits. <a href="${process.env.NEXT_PUBLIC_APP_URL}/pricing">Resubscribe anytime.</a></p>`,
          }).catch(console.error)
        }
        break
      }

      case 'invoice.payment_succeeded': {
        const invoice = event.data.object as Stripe.Invoice & { customer: string; subscription: string | null; billing_reason: string }
        if (invoice.billing_reason !== 'subscription_cycle') break

        const customerId = invoice.customer
        const { data: sub } = await supabase
          .from('subscriptions')
          .select('user_id, plan')
          .eq('stripe_customer_id', customerId)
          .single()

        if (!sub?.user_id) break

        const credits = PLAN_CREDITS[sub.plan] ?? 10
        await supabase.from('users').update({
          credits_remaining: credits,
          credits_reset_at: new Date().toISOString(),
        }).eq('id', sub.user_id)
        break
      }
    }
  } catch (err) {
    console.error('[Webhook] Handler error:', err)
    return NextResponse.json({ error: 'Webhook handler failed' }, { status: 500 })
  }

  return NextResponse.json({ received: true })
}
