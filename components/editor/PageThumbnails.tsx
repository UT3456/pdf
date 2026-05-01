'use client'

import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import type { DocumentRow } from '@/lib/supabase/types'
import { createClient } from '@/lib/supabase/client'

interface PageThumbnailsProps {
  document: DocumentRow
  currentPage: number
  onPageSelect: (page: number) => void
}

export function PageThumbnails({ document, currentPage, onPageSelect }: PageThumbnailsProps) {
  const [thumbnails, setThumbnails] = useState<string[]>([])

  useEffect(() => {
    let cancelled = false

    const generateThumbs = async () => {
      try {
        const { getDocument, GlobalWorkerOptions } = await import('pdfjs-dist')
        GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'

        const supabase = createClient()
        const { data: pdfUrl } = await supabase.storage
          .from('documents')
          .createSignedUrl(document.storage_path, 3600)

        if (!pdfUrl?.signedUrl || cancelled) return

        const pdfDoc = await getDocument(pdfUrl.signedUrl).promise
        const thumbs: string[] = []

        for (let i = 1; i <= pdfDoc.numPages; i++) {
          if (cancelled) break
          const page = await pdfDoc.getPage(i)
          const viewport = page.getViewport({ scale: 0.3 })
          const canvas = window.document.createElement('canvas')
          canvas.width = viewport.width
          canvas.height = viewport.height
          const ctx = canvas.getContext('2d')!
          await page.render({ canvas, canvasContext: ctx, viewport }).promise
          thumbs.push(canvas.toDataURL())
        }

        if (!cancelled) setThumbnails(thumbs)
      } catch (err) {
        console.error('[Thumbnails] Error:', err)
      }
    }

    generateThumbs()
    return () => { cancelled = true }
  }, [document.id, document.storage_path])

  return (
    <div className="w-[72px] flex-shrink-0 border-r border-[var(--border)] bg-[var(--surface2)] overflow-y-auto flex flex-col gap-2 py-2 px-1.5">
      {Array.from({ length: document.page_count }).map((_, i) => {
        const pageNum = i + 1
        const isActive = currentPage === pageNum
        const thumb = thumbnails[i]

        return (
          <button
            key={pageNum}
            onClick={() => onPageSelect(pageNum)}
            className={cn(
              'relative w-full aspect-[3/4] rounded border overflow-hidden transition-all flex-shrink-0 group',
              isActive
                ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]'
                : 'border-[var(--border)] hover:border-[var(--border2)]'
            )}
          >
            {thumb ? (
              <img src={thumb} alt={`Page ${pageNum}`} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-white/90 animate-pulse" />
            )}
            <span className="absolute bottom-0 left-0 right-0 text-center text-[9px] font-mono text-[var(--text3)] bg-[var(--bg)]/80 py-0.5">
              {pageNum}
            </span>
          </button>
        )
      })}
    </div>
  )
}
