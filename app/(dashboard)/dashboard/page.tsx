'use client'

import { useEffect, useState, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import { toast } from 'sonner'
import { DocumentCard } from '@/components/dashboard/DocumentCard'
import { UploadZone } from '@/components/dashboard/UploadZone'
import { CreditsBar } from '@/components/dashboard/CreditsBar'
import { Skeleton } from '@/components/ui/skeleton'
import { createClient } from '@/lib/supabase/client'
import { FileText } from 'lucide-react'
import type { DocumentRow, UserRow } from '@/lib/supabase/types'

export default function DashboardPage() {
  const [documents, setDocuments] = useState<DocumentRow[]>([])
  const [user, setUser] = useState<UserRow | null>(null)
  const [loading, setLoading] = useState(true)
  const searchParams = useSearchParams()

  const fetchData = useCallback(async () => {
    const supabase = createClient()
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return

    const [{ data: docs }, { data: userData }] = await Promise.all([
      supabase
        .from('documents')
        .select('*')
        .order('updated_at', { ascending: false }),
      supabase
        .from('users')
        .select('*')
        .eq('id', session.user.id)
        .single(),
    ])

    setDocuments(docs ?? [])
    setUser(userData)
    setLoading(false)
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  useEffect(() => {
    if (searchParams.get('upgraded') === 'true') {
      toast.success("You're now on a paid plan! Your credits have been updated.")
    }
  }, [searchParams])

  const handleDelete = (id: string) => {
    setDocuments((prev) => prev.filter((d) => d.id !== id))
  }

  const isFreePlanFull = user?.plan === 'free' && documents.length >= 3

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-3xl font-bold text-[var(--text)]">My Resumes</h1>
      </div>

      {/* Credits bar — shown when low or on free plan */}
      {user && <CreditsBar user={user} />}

      {/* Upload zone */}
      {!isFreePlanFull ? (
        <UploadZone onUploadComplete={fetchData} />
      ) : (
        <div className="rounded-xl border border-[var(--yellow)]/40 bg-[var(--yellow)]/5 p-6 mb-8 text-center">
          <p className="font-medium text-[var(--text)] mb-1">Free plan limit reached</p>
          <p className="text-sm text-[var(--text2)] mb-3">
            You&apos;ve used all 3 free uploads. Upgrade to upload more resumes.
          </p>
          <a
            href="/pricing"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--accent)] text-white text-sm font-medium hover:bg-[var(--accent-hover)] transition-colors"
          >
            Upgrade Plan
          </a>
        </div>
      )}

      {/* Document grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rounded-xl border border-[var(--border)] overflow-hidden">
              <Skeleton className="aspect-[3/4]" />
              <div className="p-4 space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
                <Skeleton className="h-8 w-full mt-3" />
              </div>
            </div>
          ))}
        </div>
      ) : documents.length === 0 ? (
        <div className="text-center py-20">
          <div className="w-20 h-20 rounded-2xl bg-[var(--surface2)] flex items-center justify-center mx-auto mb-4">
            <FileText className="w-10 h-10 text-[var(--text3)]" />
          </div>
          <h3 className="font-display text-xl font-semibold text-[var(--text)] mb-2">
            No resumes yet
          </h3>
          <p className="text-[var(--text2)] text-sm max-w-xs mx-auto">
            Upload your first PDF resume to get started editing with AI.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {documents.map((doc) => (
            <DocumentCard key={doc.id} document={doc} onDelete={handleDelete} />
          ))}
        </div>
      )}
    </div>
  )
}
