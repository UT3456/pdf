'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { createClient } from '@/lib/supabase/client'
import { getCreditsColor, getPlanColor } from '@/lib/utils'
import { LayoutDashboard, Settings, LogOut, User } from 'lucide-react'
import type { UserRow } from '@/lib/supabase/types'
import type { User as AuthUser } from '@supabase/supabase-js'

interface DashboardNavProps {
  user: UserRow | null
  sessionUser: AuthUser
}

export function DashboardNav({ user, sessionUser }: DashboardNavProps) {
  const router = useRouter()

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    toast.success('Signed out successfully')
    router.push('/')
    router.refresh()
  }

  const credits = user?.credits_remaining ?? 0
  const creditsColor = getCreditsColor(credits)
  const planColor = getPlanColor(user?.plan ?? 'free')

  const displayName = user?.full_name || sessionUser.email?.split('@')[0] || 'User'
  const initials = displayName
    .split(' ')
    .map((n: string) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)

  return (
    <header className="fixed top-0 left-0 right-0 z-40 h-14 border-b border-[var(--border)] bg-[var(--bg)]/90 backdrop-blur-md">
      <div className="h-full px-4 flex items-center justify-between max-w-screen-2xl mx-auto">
        {/* Logo */}
        <Link href="/dashboard" className="font-display text-lg font-bold text-[var(--text)]">
          Resume<span style={{ color: 'var(--accent)' }}>Forge</span>
        </Link>

        {/* Nav links */}
        <nav className="hidden md:flex items-center gap-1">
          <Link href="/dashboard">
            <Button variant="ghost" size="sm" className="gap-2">
              <LayoutDashboard className="w-4 h-4" />
              Dashboard
            </Button>
          </Link>
          <Link href="/settings">
            <Button variant="ghost" size="sm" className="gap-2">
              <Settings className="w-4 h-4" />
              Settings
            </Button>
          </Link>
        </nav>

        {/* Right side */}
        <div className="flex items-center gap-3">
          {/* Credits badge */}
          <div
            className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-mono font-medium"
            style={{
              color: creditsColor,
              borderColor: `${creditsColor}40`,
              background: `${creditsColor}10`,
            }}
          >
            <span>{credits}</span>
            <span className="text-[var(--text3)]">credits</span>
          </div>

          {/* Plan badge */}
          <Badge
            variant={
              user?.plan === 'pro'
                ? 'pro'
                : user?.plan === 'team'
                ? 'team'
                : user?.plan === 'starter'
                ? 'starter'
                : 'free'
            }
            className="hidden sm:inline-flex capitalize"
          >
            {user?.plan ?? 'free'}
          </Badge>

          {/* User dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]">
                <Avatar className="h-8 w-8 cursor-pointer hover:ring-2 hover:ring-[var(--accent)] transition-all">
                  <AvatarImage src={user?.avatar_url ?? undefined} alt={displayName} />
                  <AvatarFallback>{initials}</AvatarFallback>
                </Avatar>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col gap-0.5">
                  <p className="font-medium text-[var(--text)] text-sm">{displayName}</p>
                  <p className="text-xs text-[var(--text3)]">{sessionUser.email}</p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/settings" className="gap-2">
                  <User className="w-4 h-4" />
                  Profile
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/settings?tab=subscription" className="gap-2">
                  <span
                    className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{ background: planColor }}
                  />
                  <span className="capitalize">{user?.plan ?? 'free'} Plan</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout} className="gap-2 text-[var(--red)] focus:text-[var(--red)]">
                <LogOut className="w-4 h-4" />
                Sign Out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}
