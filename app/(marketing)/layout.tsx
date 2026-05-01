import type { Metadata } from 'next'
import Link from 'next/link'
import { Button } from '@/components/ui/button'

export const metadata: Metadata = {
  title: 'ResumeForge AI — AI-Powered PDF Resume Editor',
  description:
    'Edit your PDF resume with drag-and-drop precision. Let AI rewrite, improve, and optimize it for any job. Free to start.',
  openGraph: {
    title: 'ResumeForge AI — AI-Powered PDF Resume Editor',
    description:
      'Edit your PDF resume with drag-and-drop precision. Let AI rewrite, improve, and optimize it for any job.',
    url: 'https://resumeforge.ai',
    siteName: 'ResumeForge AI',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ResumeForge AI — AI-Powered PDF Resume Editor',
    description: 'Edit your PDF resume with drag-and-drop precision. Let AI perfect it.',
  },
  alternates: {
    canonical: 'https://resumeforge.ai',
  },
}

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[var(--bg)]">
      {/* Navbar */}
      <header className="fixed top-0 left-0 right-0 z-50 border-b border-[var(--border)]/50 bg-[var(--bg)]/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="font-display text-xl font-bold text-[var(--text)]">
            Resume<span style={{ color: 'var(--accent)' }}>Forge</span> AI
          </Link>
          <nav className="hidden md:flex items-center gap-6">
            <Link href="/#features" className="text-sm text-[var(--text2)] hover:text-[var(--text)] transition-colors">
              Features
            </Link>
            <Link href="/pricing" className="text-sm text-[var(--text2)] hover:text-[var(--text)] transition-colors">
              Pricing
            </Link>
          </nav>
          <div className="flex items-center gap-3">
            <Link href="/sign-in">
              <Button variant="ghost" size="sm">Sign In</Button>
            </Link>
            <Link href="/sign-up">
              <Button size="sm">Get Started Free</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Page content */}
      <main className="pt-16">{children}</main>

      {/* Footer */}
      <footer className="border-t border-[var(--border)] py-12 px-4">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <Link href="/" className="font-display text-lg font-bold text-[var(--text)]">
            Resume<span style={{ color: 'var(--accent)' }}>Forge</span> AI
          </Link>
          <nav className="flex items-center gap-6">
            <Link href="/pricing" className="text-sm text-[var(--text3)] hover:text-[var(--text2)] transition-colors">
              Pricing
            </Link>
            <Link href="/sign-in" className="text-sm text-[var(--text3)] hover:text-[var(--text2)] transition-colors">
              Sign In
            </Link>
            <Link href="/sign-up" className="text-sm text-[var(--text3)] hover:text-[var(--text2)] transition-colors">
              Sign Up
            </Link>
          </nav>
          <p className="text-sm text-[var(--text3)]">
            © {new Date().getFullYear()} ResumeForge AI. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  )
}
