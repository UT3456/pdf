import { Hero } from '@/components/marketing/Hero'
import { Features } from '@/components/marketing/Features'
import { Testimonials } from '@/components/marketing/Testimonials'
import { FAQ } from '@/components/marketing/FAQ'
import { PricingCards } from '@/components/marketing/PricingCard'
import Link from 'next/link'

export default function LandingPage() {
  return (
    <>
      <Hero />
      <Features />
      <Testimonials />

      {/* Pricing Preview */}
      <section className="py-24 px-4 bg-[var(--surface)]/30">
        <div className="max-w-6xl mx-auto text-center mb-16">
          <h2 className="font-display text-4xl font-bold text-[var(--text)] mb-4">
            Simple, transparent pricing
          </h2>
          <p className="text-[var(--text2)] text-lg">
            Start free. Upgrade when you need more.
          </p>
        </div>
        <PricingCards />
        <div className="text-center mt-8">
          <Link
            href="/pricing"
            className="text-[var(--accent)] hover:underline text-sm"
          >
            See full feature comparison →
          </Link>
        </div>
      </section>

      <FAQ />
    </>
  )
}
