import type { Metadata } from 'next'
import { PricingCards } from '@/components/marketing/PricingCard'
import { FAQ } from '@/components/marketing/FAQ'
import { Check, Minus } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Pricing — ResumeForge AI',
  description: 'Simple, transparent pricing for ResumeForge AI. Start free, upgrade anytime.',
}

const comparisonFeatures = [
  { feature: 'PDF uploads', free: '3 total', starter: '20/month', pro: 'Unlimited', team: 'Unlimited' },
  { feature: 'AI edits (credits)', free: '10 total', starter: '100/month', pro: '500/month', team: '2000/month' },
  { feature: 'No watermark', free: false, starter: true, pro: true, team: true },
  { feature: 'Cloud saves', free: false, starter: true, pro: true, team: true },
  { feature: 'All editor features', free: false, starter: true, pro: true, team: true },
  { feature: 'Priority AI', free: false, starter: false, pro: true, team: true },
  { feature: 'ATS score checker', free: false, starter: false, pro: true, team: true },
  { feature: 'Resume templates', free: false, starter: false, pro: true, team: true },
  { feature: 'Team seats', free: '1', starter: '1', pro: '1', team: '5' },
  { feature: 'Team dashboard', free: false, starter: false, pro: false, team: true },
  { feature: 'Priority support', free: false, starter: false, pro: false, team: true },
]

const billingFaqs = [
  {
    q: 'Can I cancel anytime?',
    a: 'Yes, cancel anytime from your settings. Your plan stays active until the end of the billing period.',
  },
  {
    q: 'What happens when I run out of credits?',
    a: "You'll see a prompt to upgrade. Your existing documents and edits are always safe.",
  },
  {
    q: 'Do unused credits roll over?',
    a: 'Credits reset at the start of each billing period. They do not roll over.',
  },
  {
    q: 'Can I switch plans?',
    a: 'Yes, upgrade or downgrade anytime. Changes take effect immediately.',
  },
]

function Cell({ value }: { value: string | boolean }) {
  if (typeof value === 'boolean') {
    return value ? (
      <Check className="w-5 h-5 text-[var(--green)] mx-auto" />
    ) : (
      <Minus className="w-5 h-5 text-[var(--text3)] mx-auto" />
    )
  }
  return <span className="text-sm text-[var(--text2)]">{value}</span>
}

export default function PricingPage() {
  return (
    <div className="py-20 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-16">
          <h1 className="font-display text-5xl font-bold text-[var(--text)] mb-4">
            Pricing
          </h1>
          <p className="text-[var(--text2)] text-xl max-w-xl mx-auto">
            Start free. No credit card required. Upgrade when you need more power.
          </p>
        </div>

        {/* Pricing cards */}
        <PricingCards />

        {/* Feature comparison table */}
        <div className="mt-24">
          <h2 className="font-display text-2xl font-bold text-[var(--text)] text-center mb-8">
            Full feature comparison
          </h2>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-[var(--border)]">
                    <th className="text-left px-6 py-4 text-sm font-medium text-[var(--text2)] w-1/3">
                      Feature
                    </th>
                    {['Free', 'Starter', 'Pro', 'Team'].map((plan) => (
                      <th key={plan} className="px-6 py-4 text-center">
                        <span className="font-display font-semibold text-[var(--text)]">{plan}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {comparisonFeatures.map((row, i) => (
                    <tr
                      key={row.feature}
                      className={`border-b border-[var(--border)] last:border-0 ${
                        i % 2 === 0 ? '' : 'bg-[var(--surface2)]/30'
                      }`}
                    >
                      <td className="px-6 py-3 text-sm text-[var(--text)]">{row.feature}</td>
                      <td className="px-6 py-3 text-center">
                        <Cell value={row.free} />
                      </td>
                      <td className="px-6 py-3 text-center">
                        <Cell value={row.starter} />
                      </td>
                      <td className="px-6 py-3 text-center">
                        <Cell value={row.pro} />
                      </td>
                      <td className="px-6 py-3 text-center">
                        <Cell value={row.team} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Billing FAQ */}
        <div className="mt-24">
          <h2 className="font-display text-2xl font-bold text-[var(--text)] text-center mb-8">
            Billing questions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            {billingFaqs.map((faq) => (
              <div key={faq.q} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
                <h3 className="font-medium text-[var(--text)] mb-2">{faq.q}</h3>
                <p className="text-sm text-[var(--text2)] leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>

        <FAQ />
      </div>
    </div>
  )
}
