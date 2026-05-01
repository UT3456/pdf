'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { createClient } from '@/lib/supabase/client'
import { formatRelativeTime } from '@/lib/utils'
import { Edit3, Trash2, Download, FileText, Layers } from 'lucide-react'
import type { DocumentRow } from '@/lib/supabase/types'

interface DocumentCardProps {
  document: DocumentRow
  onDelete: (id: string) => void
}

export function DocumentCard({ document, onDelete }: DocumentCardProps) {
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [downloading, setDownloading] = useState(false)

  const handleDelete = async () => {
    setDeleting(true)
    try {
      const supabase = createClient()
      const { error } = await supabase.from('documents').delete().eq('id', document.id)
      if (error) throw error
      onDelete(document.id)
      toast.success('Document deleted')
      setDeleteOpen(false)
    } catch {
      toast.error('Failed to delete document')
    } finally {
      setDeleting(false)
    }
  }

  const handleDownload = async () => {
    setDownloading(true)
    try {
      const res = await fetch(`/api/pdf/export/${document.id}`)
      if (!res.ok) throw new Error('Export failed')
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = window.document.createElement('a')
      a.href = url
      a.download = `${document.file_name.replace('.pdf', '')}-edited.pdf`
      a.click()
      URL.revokeObjectURL(url)
      toast.success('Resume downloaded successfully')
    } catch {
      toast.error('Download failed. Please try again.')
    } finally {
      setDownloading(false)
    }
  }

  return (
    <>
      <div className="group rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden hover:border-[var(--border2)] transition-all duration-200 hover:shadow-lg hover:shadow-black/20">
        {/* Thumbnail */}
        <div className="relative aspect-[3/4] bg-[var(--surface2)] border-b border-[var(--border)] overflow-hidden">
          {document.thumbnail_url ? (
            <Image
              src={document.thumbnail_url}
              alt={document.file_name}
              fill
              className="object-cover"
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <FileText className="w-12 h-12 text-[var(--text3)]" />
            </div>
          )}
          {/* Hover overlay */}
          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <Link href={`/editor/${document.id}`}>
              <Button size="sm" className="gap-2">
                <Edit3 className="w-4 h-4" />
                Edit
              </Button>
            </Link>
          </div>
        </div>

        {/* Card body */}
        <div className="p-4">
          <div className="flex items-start justify-between gap-2 mb-1">
            <h3 className="font-medium text-[var(--text)] text-sm truncate" title={document.file_name}>
              {document.file_name}
            </h3>
          </div>
          <div className="flex items-center gap-3 text-xs text-[var(--text3)] mb-4">
            <span className="flex items-center gap-1">
              <Layers className="w-3 h-3" />
              {document.page_count} {document.page_count === 1 ? 'page' : 'pages'}
            </span>
            <span>·</span>
            <span>{formatRelativeTime(document.updated_at)}</span>
          </div>

          {/* Actions */}
          <div className="flex gap-2">
            <Link href={`/editor/${document.id}`} className="flex-1">
              <Button variant="secondary" size="sm" className="w-full gap-1.5">
                <Edit3 className="w-3.5 h-3.5" />
                Edit
              </Button>
            </Link>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={handleDownload}
              loading={downloading}
              title="Download PDF"
            >
              <Download className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setDeleteOpen(true)}
              title="Delete document"
              className="hover:text-[var(--red)]"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Delete confirmation dialog */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete document?</DialogTitle>
            <DialogDescription>
              This will permanently delete &ldquo;{document.file_name}&rdquo; and all its edits.
              This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} loading={deleting}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
