'use client'

import { useState } from 'react'
import { Check, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'

interface PricingTier {
  name: string
  monthlyPrice: number
  annualPrice: number
  description: string
  features: string[]
  priceId: { monthly: string; annual: string }
  popular?: boolean
  plan: string
}

const tiers: PricingTier[] = [
  {
    name: 'Free',
    monthlyPrice: 0,
    annualPrice: 0,
    description: 'Perfect for trying out ResumeForge',
    plan: 'free',
    priceId: { monthly: '', annual: '' },
    features: [
      '3 PDF uploads total',
      '10 AI edits total',
      'Watermark on export',
      'Basic editor features',
    ],
  },
  {
    name: 'Starter',
    monthlyPrice: 9,
    annualPrice: 7,
    description: 'For active job seekers',
    plan: 'starter',
    priceId: {
      monthly: process.env.NEXT_PUBLIC_STRIPE_STARTER_MONTHLY || 'price_starter_monthly',
      annual: process.env.NEXT_PUBLIC_STRIPE_STARTER_ANNUAL || 'price_starter_annual',
    },
    features: [
      '20 PDF uploads/month',
      '100 AI edits/month',
      'No watermark',
      'Cloud saves',
      'All editor features',
    ],
  },
  {
    name: 'Pro',
    monthlyPrice: 19,
    annualPrice: 15,
    description: 'For serious professionals',
    plan: 'pro',
    popular: true,
    priceId: {
      monthly: process.env.NEXT_PUBLIC_STRIPE_PRO_MONTHLY || 'price_pro_monthly',
      annual: process.env.NEXT_PUBLIC_STRIPE_PRO_ANNUAL || 'price_pro_annual',
    },
    features: [
      'Unlimited PDF uploads',
      '500 AI edits/month',
      'No watermark',
      'Priority AI (faster responses)',
      'ATS score checker',
      'Resume templates',
    ],
  },
  {
    name: 'Team',
    monthlyPrice: 49,
    annualPrice: 39,
    description: 'For teams and agencies',
    plan: 'team',
    priceId: {
      monthly: process.env.NEXT_PUBLIC_STRIPE_TEAM_MONTHLY || 'price_team_monthly',
      annual: process.env.NEXT_PUBLIC_STRIPE_TEAM_ANNUAL || 'price_team_annual',
    },
    features: [
      'Everything in Pro',
      '5 seats',
      '2000 AI edits/month shared',
      'Team dashboard',
      'Priority support',
    ],
  },
]

export function PricingCards() {
  const [annual, setAnnual] = useState(false)

  const handleCheckout = async (tier: PricingTier) => {
    if (tier.plan === 'free') return
    const priceId = annual ? tier.priceId.annual : tier.priceId.monthly
    const res = await fetch('/api/stripe/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ priceId, billingInterval: annual ? 'annual' : 'monthly' }),
    })
    const data = await res.json()
    if (data.checkoutUrl) {
      window.location.href = data.checkoutUrl
    }
  }

  return (
    <div>
      {/* Annual toggle */}
      <div className="flex items-center justify-center gap-3 mb-12">
        <Label htmlFor="billing-toggle" className="text-[var(--text)] cursor-pointer">
          Monthly
        </Label>
        <Switch
          id="billing-toggle"
          checked={annual}
          onCheckedChange={setAnnual}
        />
        <Label htmlFor="billing-toggle" className="text-[var(--text)] cursor-pointer flex items-center gap-2">
          Annual
          <Badge variant="success" className="text-xs">Save 20%</Badge>
        </Label>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
        {tiers.map((tier) => (
          <div
            key={tier.name}
            className={`relative rounded-xl border p-6 flex flex-col ${
              tier.popular
                ? 'border-[var(--accent)] bg-[var(--surface)] shadow-lg shadow-[var(--accent)]/10'
                : 'border-[var(--border)] bg-[var(--surface)]'
            }`}
          >
            {tier.popular && (
              <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                <Badge variant="default" className="flex items-center gap-1">
                  <Zap className="w-3 h-3" />
                  Most Popular
                </Badge>
              </div>
            )}

            <div className="mb-6">
              <h3 className="font-display text-lg font-bold text-[var(--text)] mb-1">{tier.name}</h3>
              <p className="text-[var(--text2)] text-sm mb-4">{tier.description}</p>
              <div className="flex items-end gap-1">
                {annual && tier.monthlyPrice > 0 && (
                  <span className="text-[var(--text3)] text-sm line-through">
                    ${tier.monthlyPrice}
                  </span>
                )}
                <span className="font-display text-4xl font-bold text-[var(--text)]">
                  ${annual ? tier.annualPrice : tier.monthlyPrice}
                </span>
                {tier.monthlyPrice > 0 && (
                  <span className="text-[var(--text2)] text-sm mb-1">/mo</span>
                )}
              </div>
              {annual && tier.monthlyPrice > 0 && (
                <p className="text-xs text-[var(--text3)] mt-1">
                  Billed ${tier.annualPrice * 12}/year
                </p>
              )}
            </div>

            <ul className="space-y-3 flex-1 mb-6">
              {tier.features.map((feature) => (
                <li key={feature} className="flex items-start gap-2 text-sm">
                  <Check className="w-4 h-4 text-[var(--green)] flex-shrink-0 mt-0.5" />
                  <span className="text-[var(--text2)]">{feature}</span>
                </li>
              ))}
            </ul>

            <Button
              variant={tier.popular ? 'default' : 'outline'}
              className="w-full"
              onClick={() => handleCheckout(tier)}
              disabled={tier.plan === 'free'}
            >
              {tier.plan === 'free' ? 'Current Plan' : 'Get Started'}
            </Button>
          </div>
        ))}
      </div>
    </div>
  )
}
