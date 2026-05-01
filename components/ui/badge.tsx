import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-[var(--accent)] text-white',
        secondary: 'border-[var(--border)] bg-[var(--surface2)] text-[var(--text2)]',
        destructive: 'border-transparent bg-[var(--red)]/20 text-[var(--red)] border-[var(--red)]/30',
        outline: 'border-[var(--border2)] text-[var(--text2)]',
        success: 'border-transparent bg-[var(--green)]/20 text-[var(--green)] border-[var(--green)]/30',
        warning: 'border-transparent bg-[var(--yellow)]/20 text-[var(--yellow)] border-[var(--yellow)]/30',
        accent: 'border-[var(--accent)]/30 bg-[var(--accent-glow)] text-[var(--accent)]',
        free: 'border-[var(--border)] bg-[var(--surface2)] text-[var(--text2)]',
        starter: 'border-blue-500/30 bg-blue-500/10 text-blue-400',
        pro: 'border-[var(--accent)]/30 bg-[var(--accent-glow)] text-[var(--accent)]',
        team: 'border-[var(--green)]/30 bg-[var(--green)]/10 text-[var(--green)]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge, badgeVariants }
