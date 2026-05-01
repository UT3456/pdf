import Link from 'next/link'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[var(--bg)] flex flex-col">
      {/* Minimal header */}
      <header className="px-6 py-5 flex items-center">
        <Link href="/" className="font-display text-xl font-bold text-[var(--text)]">
          Resume<span style={{ color: 'var(--accent)' }}>Forge</span> AI
        </Link>
      </header>

      {/* Centered content */}
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">{children}</div>
      </main>

      {/* Background orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
        <div
          className="absolute -top-40 -right-40 w-96 h-96 rounded-full opacity-10"
          style={{ background: 'radial-gradient(circle, #7c6af7 0%, transparent 70%)' }}
        />
        <div
          className="absolute bottom-0 -left-32 w-80 h-80 rounded-full opacity-10"
          style={{ background: 'radial-gradient(circle, #6a58e0 0%, transparent 70%)' }}
        />
      </div>
    </div>
  )
}
