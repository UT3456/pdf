import { NextRequest, NextResponse } from 'next/server'
import { Resend } from 'resend'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  const resend = new Resend(process.env.RESEND_API_KEY)
  try {
    const { email, fullName } = await request.json()
    if (!email) return NextResponse.json({ ok: false }, { status: 400 })

    await resend.emails.send({
      from: 'ResumeForge AI <noreply@resumeforge.ai>',
      to: email,
      subject: 'Welcome to ResumeForge AI 🎉',
      html: `
        <div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:32px">
          <h1 style="font-size:24px;font-weight:800;color:#0a0a0f">Welcome to ResumeForge AI${fullName ? `, ${fullName}` : ''}!</h1>
          <p style="color:#5a5a70;margin:16px 0">You have <strong style="color:#7c6af7">10 free AI credits</strong> to get started.</p>
          <p style="color:#5a5a70">Upload your first resume and let AI perfect it — rewrite bullet points, optimize for ATS, fix grammar, and more.</p>
          <a href="${process.env.NEXT_PUBLIC_APP_URL}/dashboard"
             style="display:inline-block;margin-top:24px;padding:12px 24px;background:#7c6af7;color:#fff;border-radius:8px;text-decoration:none;font-weight:600">
            Go to Dashboard →
          </a>
          <p style="margin-top:32px;color:#9898b0;font-size:12px">ResumeForge AI · Helping you land your dream job</p>
        </div>
      `,
    })

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[Welcome Email]', err)
    return NextResponse.json({ ok: false })
  }
}
