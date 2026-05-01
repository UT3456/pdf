import { MousePointer2, Sparkles, Cloud, Download } from 'lucide-react'

const features = [
  {
    icon: MousePointer2,
    title: 'Drag & Drop Editor',
    description:
      'Move, resize, reorder any text block on your resume with pixel-perfect precision. No design skills required.',
    gradient: 'from-violet-500/20 to-purple-600/20',
    iconColor: '#7c6af7',
  },
  {
    icon: Sparkles,
    title: 'AI Resume Coach',
    description:
      'Chat with AI to rewrite bullet points, improve tone, and optimize for ATS. Powered by Gemini, Llama, and more.',
    gradient: 'from-blue-500/20 to-indigo-600/20',
    iconColor: '#60a5fa',
  },
  {
    icon: Cloud,
    title: 'Cloud Saves',
    description:
      'All edits saved automatically in real-time. Access your resume from any device, anytime.',
    gradient: 'from-teal-500/20 to-emerald-600/20',
    iconColor: '#34d399',
  },
  {
    icon: Download,
    title: 'One-Click Export',
    description:
      'Download your perfectly edited resume as a polished PDF instantly. Pixel-perfect output every time.',
    gradient: 'from-orange-500/20 to-amber-600/20',
    iconColor: '#fbbf24',
  },
]

const steps = [
  {
    num: '01',
    title: 'Upload your PDF resume',
    description: 'Drag and drop your existing PDF resume. We render it instantly, ready to edit.',
  },
  {
    num: '02',
    title: 'Edit manually or ask AI to improve it',
    description:
      'Use our drag-and-drop editor to move text, or ask AI to rewrite sections for maximum impact.',
  },
  {
    num: '03',
    title: 'Download the polished result',
    description:
      'Export your refined resume as a clean PDF. Ready for applications in seconds.',
  },
]

export function Features() {
  return (
    <>
      {/* Features Section */}
      <section id="features" className="py-24 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[var(--border2)] text-[var(--text2)] text-sm mb-4">
              Everything you need
            </div>
            <h2 className="font-display text-4xl font-bold text-[var(--text)] mb-4">
              Edit smarter, not harder
            </h2>
            <p className="text-[var(--text2)] text-lg max-w-xl mx-auto">
              Professional tools that would cost thousands in design software, now free in your browser.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {features.map((feature) => {
              const Icon = feature.icon
              return (
                <div
                  key={feature.title}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 hover:border-[var(--border2)] transition-colors group"
                >
                  <div
                    className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feature.gradient} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}
                  >
                    <Icon style={{ color: feature.iconColor }} className="w-6 h-6" />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[var(--text)] mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-[var(--text2)] text-sm leading-relaxed">{feature.description}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="py-24 px-4 bg-[var(--surface)]/50">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="font-display text-4xl font-bold text-[var(--text)] mb-4">
              Up and running in minutes
            </h2>
            <p className="text-[var(--text2)] text-lg">
              Three simple steps to a polished, AI-optimized resume.
            </p>
          </div>

          <div className="relative">
            {/* Connecting line */}
            <div className="absolute left-8 top-12 bottom-12 w-px bg-gradient-to-b from-[var(--accent)] via-[var(--accent)]/50 to-transparent hidden md:block" />

            <div className="space-y-8">
              {steps.map((step, i) => (
                <div key={step.num} className="flex gap-6 items-start">
                  <div
                    className="flex-shrink-0 w-16 h-16 rounded-full border-2 border-[var(--accent)]/30 bg-[var(--accent-glow)] flex items-center justify-center font-mono text-sm font-bold text-[var(--accent)] z-10"
                    style={{ animationDelay: `${i * 0.15}s` }}
                  >
                    {step.num}
                  </div>
                  <div className="pt-3">
                    <h3 className="font-display text-xl font-semibold text-[var(--text)] mb-2">
                      {step.title}
                    </h3>
                    <p className="text-[var(--text2)] leading-relaxed">{step.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
