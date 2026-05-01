'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { ArrowRight, ChevronDown } from 'lucide-react'

export function Hero() {
  const scrollToFeatures = () => {
    document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden px-4">
      {/* Animated background orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div
          className="absolute -top-40 -left-40 w-96 h-96 rounded-full opacity-20 animate-float"
          style={{ background: 'radial-gradient(circle, #7c6af7 0%, transparent 70%)' }}
        />
        <div
          className="absolute top-1/3 -right-32 w-80 h-80 rounded-full opacity-15 animate-float-delayed"
          style={{ background: 'radial-gradient(circle, #6a58e0 0%, transparent 70%)' }}
        />
        <div
          className="absolute bottom-0 left-1/3 w-72 h-72 rounded-full opacity-10 animate-float"
          style={{ background: 'radial-gradient(circle, #4338ca 0%, transparent 70%)', animationDelay: '3s' }}
        />
      </div>

      {/* Grid pattern overlay */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.03]"
        style={{
          backgroundImage: `linear-gradient(var(--text) 1px, transparent 1px), linear-gradient(90deg, var(--text) 1px, transparent 1px)`,
          backgroundSize: '40px 40px',
        }}
      />

      <div className="relative z-10 text-center max-w-4xl mx-auto">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[var(--accent)]/30 bg-[var(--accent-glow)] text-[var(--accent)] text-sm font-medium mb-8">
          <span className="w-2 h-2 rounded-full bg-[var(--accent)] animate-pulse" />
          AI-Powered Resume Editor
        </div>

        {/* Headline */}
        <h1
          className="font-display mb-6"
          style={{ fontSize: 'clamp(2.5rem, 6vw, 4.5rem)', fontWeight: 800, lineHeight: 1.05 }}
        >
          <span className="text-[var(--text)]">Edit Your Resume.</span>
          <br />
          <span style={{ color: 'var(--accent)' }}>Let AI Perfect It.</span>
        </h1>

        {/* Subheadline */}
        <p className="text-[var(--text2)] text-xl max-w-2xl mx-auto mb-10 leading-relaxed">
          Upload your PDF resume, edit with drag-and-drop precision, and let AI rewrite, improve,
          and optimize it for any job.
        </p>

        {/* CTAs */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
          <Link href="/sign-up">
            <Button size="xl" className="gap-2 shadow-lg shadow-[var(--accent)]/20 hover:shadow-[var(--accent)]/30 transition-shadow">
              Start Free — No Credit Card
              <ArrowRight className="w-5 h-5" />
            </Button>
          </Link>
          <Button
            variant="outline"
            size="xl"
            onClick={scrollToFeatures}
            className="gap-2"
          >
            See How It Works
            <ChevronDown className="w-5 h-5" />
          </Button>
        </div>

        {/* Social proof */}
        <p className="mt-8 text-[var(--text3)] text-sm">
          Free to start · No credit card required · 10 AI edits included
        </p>

        {/* Mock editor preview */}
        <div className="mt-16 relative mx-auto max-w-3xl">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl overflow-hidden">
            {/* Editor chrome bar */}
            <div className="flex items-center gap-2 px-4 h-10 border-b border-[var(--border)] bg-[var(--surface2)]">
              <div className="flex gap-1.5">
                <span className="w-3 h-3 rounded-full bg-[var(--red)] opacity-60" />
                <span className="w-3 h-3 rounded-full bg-[var(--yellow)] opacity-60" />
                <span className="w-3 h-3 rounded-full bg-[var(--green)] opacity-60" />
              </div>
              <div className="flex-1 flex items-center justify-center">
                <div className="px-4 py-0.5 bg-[var(--surface3)] rounded text-xs text-[var(--text3)] font-mono">
                  resumeforge.ai/editor/my-resume
                </div>
              </div>
            </div>

            {/* Editor layout preview */}
            <div className="flex h-64">
              {/* Left thumbnails strip */}
              <div className="w-16 border-r border-[var(--border)] bg-[var(--surface2)] p-2 flex flex-col gap-2">
                {[1, 2].map((n) => (
                  <div
                    key={n}
                    className={`w-full aspect-[3/4] rounded border ${
                      n === 1
                        ? 'border-[var(--accent)] bg-white/5'
                        : 'border-[var(--border)] bg-[var(--surface3)]'
                    }`}
                  />
                ))}
              </div>
              {/* Canvas area */}
              <div className="flex-1 bg-[var(--surface3)] flex items-center justify-center">
                <div className="w-40 h-52 bg-white rounded shadow-lg" />
              </div>
              {/* Right chat panel */}
              <div className="w-44 border-l border-[var(--border)] bg-[var(--surface2)] p-3 flex flex-col gap-2">
                <div className="text-xs text-[var(--text3)] font-display font-semibold mb-1">AI Assistant</div>
                <div className="bg-[var(--surface3)] rounded-lg p-2 text-xs text-[var(--text2)]">
                  I can improve your summary to be more impactful...
                </div>
                <div className="ml-auto bg-[var(--accent)]/20 rounded-lg p-2 text-xs text-[var(--accent)]">
                  Make it more senior
                </div>
                <div className="mt-auto h-8 rounded-lg bg-[var(--surface3)] border border-[var(--border)]" />
              </div>
            </div>
          </div>

          {/* Glow effect under the preview */}
          <div
            className="absolute -bottom-8 left-1/2 -translate-x-1/2 w-2/3 h-16 blur-3xl opacity-30"
            style={{ background: 'var(--accent)' }}
          />
        </div>
      </div>
    </section>
  )
}
