import { Star } from 'lucide-react'

const testimonials = [
  {
    name: 'Marcus Chen',
    role: 'Senior Software Engineer',
    company: 'Stripe',
    avatar: 'MC',
    rating: 5,
    text: "I landed 3 interviews in a week after using ResumeForge AI. The AI suggestions transformed my generic bullet points into powerful achievement statements. The ATS optimization alone was worth it.",
  },
  {
    name: 'Priya Sharma',
    role: 'Product Manager',
    company: 'Figma',
    avatar: 'PS',
    rating: 5,
    text: "The drag-and-drop editor is incredibly intuitive. I spent 2 hours perfecting my layout — something that would've taken a day in Word. The AI coach helped me rewrite my summary to sound genuinely senior.",
  },
  {
    name: 'Jordan Williams',
    role: 'Data Analyst',
    company: 'Airbnb',
    avatar: 'JW',
    rating: 5,
    text: "ResumeForge is the first tool that actually understood what I needed. It noticed I was underselling my impact and rewrote my metrics to be 10x more compelling. Got the job offer I was aiming for.",
  },
]

export function Testimonials() {
  return (
    <section className="py-24 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="font-display text-4xl font-bold text-[var(--text)] mb-4">
            Loved by job seekers
          </h2>
          <p className="text-[var(--text2)] text-lg">
            Join thousands of professionals who landed their dream roles.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {testimonials.map((t) => (
            <div
              key={t.name}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 flex flex-col gap-4 hover:border-[var(--border2)] transition-colors"
            >
              {/* Stars */}
              <div className="flex gap-0.5">
                {Array.from({ length: t.rating }).map((_, i) => (
                  <Star
                    key={i}
                    className="w-4 h-4 fill-[var(--yellow)] text-[var(--yellow)]"
                  />
                ))}
              </div>

              {/* Text */}
              <p className="text-[var(--text2)] text-sm leading-relaxed flex-1">
                &ldquo;{t.text}&rdquo;
              </p>

              {/* Author */}
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[var(--accent-glow)] border border-[var(--accent)]/20 flex items-center justify-center text-[var(--accent)] text-xs font-bold font-mono">
                  {t.avatar}
                </div>
                <div>
                  <p className="text-sm font-medium text-[var(--text)]">{t.name}</p>
                  <p className="text-xs text-[var(--text3)]">
                    {t.role} · {t.company}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
