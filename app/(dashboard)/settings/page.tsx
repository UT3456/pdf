'use client'

import { useEffect, useState, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import { toast } from 'sonner'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { createClient } from '@/lib/supabase/client'
import { formatDate, formatRelativeTime, getPlanColor } from '@/lib/utils'
import { User, CreditCard, BarChart2, AlertTriangle } from 'lucide-react'
import type { UserRow, AISessionRow } from '@/lib/supabase/types'

const MAX_CREDITS: Record<string, number> = {
  free: 10,
  starter: 100,
  pro: 500,
  team: 2000,
}

export default function SettingsPage() {
  const searchParams = useSearchParams()
  const defaultTab = searchParams.get('tab') ?? 'profile'

  const [user, setUser] = useState<UserRow | null>(null)
  const [sessions, setSessions] = useState<AISessionRow[]>([])
  const [sessionPage, setSessionPage] = useState(0)
  const [loading, setLoading] = useState(true)

  // Profile form state
  const [fullName, setFullName] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)

  // Delete account
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState('')
  const [deleting, setDeleting] = useState(false)

  const fetchData = useCallback(async () => {
    const supabase = createClient()
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return

    const [{ data: userData }, { data: sessionData }] = await Promise.all([
      supabase.from('users').select('*').eq('id', session.user.id).single(),
      supabase
        .from('ai_sessions')
        .select('*')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false })
        .limit(50),
    ])

    setUser(userData)
    setFullName(userData?.full_name ?? '')
    setSessions(sessionData ?? [])
    setLoading(false)
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const handleSaveProfile = async () => {
    setSavingProfile(true)
    try {
      const supabase = createClient()
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) return

      const { error } = await supabase
        .from('users')
        .update({ full_name: fullName })
        .eq('id', session.user.id)

      if (error) throw error
      toast.success('Profile updated')
      fetchData()
    } catch {
      toast.error('Failed to update profile')
    } finally {
      setSavingProfile(false)
    }
  }

  const handleDeleteAccount = async () => {
    if (deleteConfirm !== 'DELETE') return
    setDeleting(true)
    try {
      const res = await fetch('/api/user/delete', { method: 'DELETE' })
      if (!res.ok) throw new Error('Delete failed')
      const supabase = createClient()
      await supabase.auth.signOut()
      window.location.href = '/'
    } catch {
      toast.error('Failed to delete account')
      setDeleting(false)
    }
  }

  const handleManageBilling = async () => {
    try {
      const res = await fetch('/api/stripe/portal', { method: 'POST' })
      const data = await res.json()
      if (data.url) window.location.href = data.url
    } catch {
      toast.error('Failed to open billing portal')
    }
  }

  const handleExportData = async () => {
    try {
      const supabase = createClient()
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) return

      const [{ data: docs }, { data: aiSessions }] = await Promise.all([
        supabase.from('documents').select('*'),
        supabase.from('ai_sessions').select('*'),
      ])

      const exportData = {
        user,
        documents: docs,
        ai_sessions: aiSessions,
        exported_at: new Date().toISOString(),
      }

      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'resumeforge-data-export.json'
      a.click()
      URL.revokeObjectURL(url)
      toast.success('Data exported successfully')
    } catch {
      toast.error('Export failed')
    }
  }

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8 space-y-4">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-96 w-full" />
      </div>
    )
  }

  const max = MAX_CREDITS[user?.plan ?? 'free']
  const creditsUsed = max - (user?.credits_remaining ?? 0)
  const pageSize = 10
  const pageSessions = sessions.slice(sessionPage * pageSize, (sessionPage + 1) * pageSize)

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="font-display text-3xl font-bold text-[var(--text)] mb-8">Settings</h1>

      <Tabs defaultValue={defaultTab}>
        <TabsList className="mb-6">
          <TabsTrigger value="profile" className="gap-2">
            <User className="w-4 h-4" />Profile
          </TabsTrigger>
          <TabsTrigger value="subscription" className="gap-2">
            <CreditCard className="w-4 h-4" />Subscription
          </TabsTrigger>
          <TabsTrigger value="usage" className="gap-2">
            <BarChart2 className="w-4 h-4" />Usage
          </TabsTrigger>
          <TabsTrigger value="danger" className="gap-2">
            <AlertTriangle className="w-4 h-4" />Danger Zone
          </TabsTrigger>
        </TabsList>

        {/* Profile Tab */}
        <TabsContent value="profile">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[var(--text)]">Profile</h2>
            <div className="space-y-1.5">
              <Label>Full Name</Label>
              <Input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your name"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input value={user?.email ?? ''} disabled className="opacity-60" />
              <p className="text-xs text-[var(--text3)]">Email cannot be changed.</p>
            </div>
            <Button onClick={handleSaveProfile} loading={savingProfile}>
              Save Changes
            </Button>
          </div>
        </TabsContent>

        {/* Subscription Tab */}
        <TabsContent value="subscription">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-6">
            <h2 className="font-display text-lg font-semibold text-[var(--text)]">Subscription</h2>
            <div className="flex items-center gap-3">
              <span className="text-[var(--text2)]">Current plan:</span>
              <Badge
                variant={
                  user?.plan === 'pro' ? 'pro' : user?.plan === 'team' ? 'team' :
                  user?.plan === 'starter' ? 'starter' : 'free'
                }
                className="capitalize text-sm px-3 py-1"
              >
                {user?.plan ?? 'free'}
              </Badge>
            </div>
            <div>
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="text-[var(--text2)]">Credits remaining</span>
                <span className="font-mono text-[var(--text)]">
                  {user?.credits_remaining ?? 0} / {max}
                </span>
              </div>
              <Progress value={(user?.credits_remaining ?? 0) / max * 100} />
            </div>
            <div className="flex flex-wrap gap-3">
              {user?.plan !== 'pro' && user?.plan !== 'team' && (
                <a href="/pricing">
                  <Button variant="default">Upgrade Plan</Button>
                </a>
              )}
              {user?.plan !== 'free' && (
                <Button variant="outline" onClick={handleManageBilling}>
                  Manage Billing
                </Button>
              )}
            </div>
          </div>
        </TabsContent>

        {/* Usage Tab */}
        <TabsContent value="usage">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-6">
            <h2 className="font-display text-lg font-semibold text-[var(--text)]">Usage</h2>
            <div>
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="text-[var(--text2)]">AI credits used this period</span>
                <span className="font-mono text-[var(--text)]">{creditsUsed} / {max}</span>
              </div>
              <Progress value={(creditsUsed / max) * 100} />
            </div>

            <div>
              <h3 className="font-medium text-[var(--text)] mb-3 text-sm">AI Sessions</h3>
              {sessions.length === 0 ? (
                <p className="text-sm text-[var(--text3)]">No AI sessions yet.</p>
              ) : (
                <div className="rounded-lg border border-[var(--border)] overflow-hidden">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-[var(--border)] bg-[var(--surface2)]">
                        <th className="text-left px-4 py-2.5 text-xs font-medium text-[var(--text3)]">Date</th>
                        <th className="text-left px-4 py-2.5 text-xs font-medium text-[var(--text3)]">Prompt</th>
                        <th className="text-left px-4 py-2.5 text-xs font-medium text-[var(--text3)]">Model</th>
                        <th className="text-right px-4 py-2.5 text-xs font-medium text-[var(--text3)]">Tokens</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pageSessions.map((s) => (
                        <tr key={s.id} className="border-b border-[var(--border)] last:border-0">
                          <td className="px-4 py-2.5 text-[var(--text3)] whitespace-nowrap text-xs">
                            {formatRelativeTime(s.created_at)}
                          </td>
                          <td className="px-4 py-2.5 text-[var(--text2)] max-w-xs truncate">
                            {s.prompt}
                          </td>
                          <td className="px-4 py-2.5 text-[var(--text3)] text-xs whitespace-nowrap">
                            {s.model_used}
                          </td>
                          <td className="px-4 py-2.5 text-[var(--text3)] text-xs text-right font-mono">
                            {s.tokens_used}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {sessions.length > pageSize && (
                <div className="flex items-center justify-between mt-3">
                  <span className="text-xs text-[var(--text3)]">
                    Page {sessionPage + 1} of {Math.ceil(sessions.length / pageSize)}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={sessionPage === 0}
                      onClick={() => setSessionPage((p) => p - 1)}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={(sessionPage + 1) * pageSize >= sessions.length}
                      onClick={() => setSessionPage((p) => p + 1)}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </TabsContent>

        {/* Danger Zone Tab */}
        <TabsContent value="danger">
          <div className="rounded-xl border border-[var(--red)]/30 bg-[var(--surface)] p-6 space-y-6">
            <h2 className="font-display text-lg font-semibold text-[var(--red)]">Danger Zone</h2>

            <div className="flex items-center justify-between py-4 border-b border-[var(--border)]">
              <div>
                <p className="font-medium text-[var(--text)] text-sm">Export all data</p>
                <p className="text-xs text-[var(--text2)] mt-0.5">
                  Download a JSON file with all your documents, edits, and AI sessions.
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={handleExportData}>
                Export Data
              </Button>
            </div>

            <div className="flex items-center justify-between py-4">
              <div>
                <p className="font-medium text-[var(--red)] text-sm">Delete account</p>
                <p className="text-xs text-[var(--text2)] mt-0.5">
                  Permanently delete your account and all data. This cannot be undone.
                </p>
              </div>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => setDeleteOpen(true)}
              >
                Delete Account
              </Button>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* Delete confirmation dialog */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-[var(--red)]">Delete your account?</DialogTitle>
            <DialogDescription>
              This will permanently delete your account, all documents, edits, and AI session history.
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label>Type &ldquo;DELETE&rdquo; to confirm</Label>
            <Input
              value={deleteConfirm}
              onChange={(e) => setDeleteConfirm(e.target.value)}
              placeholder="DELETE"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteAccount}
              disabled={deleteConfirm !== 'DELETE'}
              loading={deleting}
            >
              Delete My Account
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
