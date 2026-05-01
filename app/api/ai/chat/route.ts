import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'
import { Ratelimit } from '@upstash/ratelimit'
import { Redis } from '@upstash/redis'
import { callAI } from '@/lib/ai/model-router'
import type { Database } from '@/lib/supabase/types'

export const dynamic = 'force-dynamic'

let _ratelimit: Ratelimit | undefined
function getRatelimit(): Ratelimit {
  if (!_ratelimit) {
    _ratelimit = new Ratelimit({
      redis: Redis.fromEnv(),
      limiter: Ratelimit.slidingWindow(20, '1 m'),
      analytics: false,
    })
  }
  return _ratelimit
}

const SYSTEM_PROMPT = `You are a professional resume editor and career coach. Help users improve their PDF resumes. When asked to rewrite or improve content, provide the improved text clearly formatted and ready to apply. Be concise, professional, and results-oriented. Focus on strong action verbs, quantifiable achievements, and ATS-friendly language.`

export async function POST(request: NextRequest) {
  const cookieStore = await cookies()

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll() },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
        },
      },
    }
  )

  const { data: { session } } = await supabase.auth.getSession()
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: { message: string; pageText: string; documentId: string }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }

  const { message, pageText, documentId } = body
  if (!message?.trim()) {
    return NextResponse.json({ error: 'Message is required' }, { status: 400 })
  }

  // Check credits
  const { data: user } = await supabase
    .from('users')
    .select('credits_remaining')
    .eq('id', session.user.id)
    .single()

  if (!user || user.credits_remaining <= 0) {
    return NextResponse.json(
      { error: 'No credits remaining', upgradeUrl: '/pricing' },
      { status: 402 }
    )
  }

  // Rate limit
  const { success: rateLimitOk } = await getRatelimit().limit(`ratelimit:${session.user.id}`)
  if (!rateLimitOk) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait a moment.' },
      { status: 429 }
    )
  }

  // Call AI
  let result: { text: string; model: string; tokensUsed: number }
  try {
    result = await callAI(message, pageText ?? '', SYSTEM_PROMPT)
  } catch (err) {
    console.error('[AI Chat] All providers failed:', err)
    return NextResponse.json(
      { error: 'AI service temporarily unavailable. Please try again in a moment.' },
      { status: 503 }
    )
  }

  // Deduct credit
  const { data: updatedUser } = await supabase
    .from('users')
    .update({ credits_remaining: user.credits_remaining - 1 })
    .eq('id', session.user.id)
    .select('credits_remaining')
    .single()

  // Log session
  await supabase.from('ai_sessions').insert({
    user_id: session.user.id,
    document_id: documentId,
    prompt: message,
    response: result.text,
    model_used: result.model,
    tokens_used: result.tokensUsed,
  })

  return NextResponse.json({
    success: true,
    response: result.text,
    model_used: result.model,
    credits_remaining: updatedUser?.credits_remaining ?? user.credits_remaining - 1,
  })
}
