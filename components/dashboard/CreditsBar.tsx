import Link from 'next/link'
import { Progress } from '@/components/ui/progress'
import { Button } from '@/components/ui/button'
import { Zap } from 'lucide-react'
import type { UserRow } from '@/lib/supabase/types'

const MAX_CREDITS: Record<string, number> = {
  free: 10,
  starter: 100,
  pro: 500,
  team: 2000,
}

interface CreditsBarProps {
  user: UserRow
}

export function CreditsBar({ user }: CreditsBarProps) {
  const max = MAX_CREDITS[user.plan] ?? 10
  const used = max - user.credits_remaining
  const pct = Math.max(0, Math.min(100, (user.credits_remaining / max) * 100))
  const isLow = user.credits_remaining < 5
  const isEmpty = user.credits_remaining <= 0

  if (user.plan !== 'free' && !isLow) return null

  return (
    <div
      className={`rounded-xl border px-5 py-4 mb-6 flex flex-col sm:flex-row sm:items-center gap-4 ${
        isEmpty
          ? 'border-[var(--red)]/40 bg-[var(--red)]/5'
          : isLow
          ? 'border-[var(--yellow)]/40 bg-[var(--yellow)]/5'
          : 'border-[var(--border)] bg-[var(--surface)]'
      }`}
    >
      <div className="flex-1">
        <div className="flex items-center justify-between mb-2">
          <p className="text-sm font-medium text-[var(--text)]">
            {isEmpty ? 'No AI credits remaining' : `${user.credits_remaining} credits left`}
          </p>
          <span className="text-xs text-[var(--text3)] font-mono">
            {used}/{max} used
          </span>
        </div>
        <Progress
          value={pct}
          className="h-1.5"
          style={{
            '--progress-color': isEmpty
              ? 'var(--red)'
              : isLow
              ? 'var(--yellow)'
              : 'var(--accent)',
          } as React.CSSProperties}
        />
        <p className="text-xs text-[var(--text3)] mt-1.5">
          {isEmpty
            ? 'Upgrade to continue using AI features.'
            : 'Upgrade for more AI credits per month.'}
        </p>
      </div>
      <Link href="/pricing">
        <Button size="sm" className="gap-2 flex-shrink-0">
          <Zap className="w-4 h-4" />
          Upgrade
        </Button>
      </Link>
    </div>
  )
}
