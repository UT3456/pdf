import Stripe from 'stripe'

let _stripe: Stripe | undefined
export function getStripe(): Stripe {
  if (!_stripe) {
    _stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
      apiVersion: '2026-04-22.dahlia',
      typescript: true,
    })
  }
  return _stripe
}

export const PLAN_CREDITS: Record<string, number> = {
  starter: 100,
  pro: 500,
  team: 2000,
  free: 10,
}

export const PLAN_NAMES: Record<string, string> = {
  starter: 'Starter',
  pro: 'Pro',
  team: 'Team',
  free: 'Free',
}
