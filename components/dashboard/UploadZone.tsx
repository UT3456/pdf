'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Progress } from '@/components/ui/progress'
import { UploadCloud, FileText } from 'lucide-react'

interface UploadZoneProps {
  onUploadComplete: () => void
}

export function UploadZone({ onUploadComplete }: UploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const router = useRouter()

  const upload = async (file: File) => {
    if (file.type !== 'application/pdf') {
      toast.error('Please upload a PDF file')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Upload failed. Please try a PDF under 10MB.')
      return
    }

    setUploading(true)
    setProgress(20)

    try {
      const formData = new FormData()
      formData.append('file', file)

      setProgress(50)
      const res = await fetch('/api/pdf/upload', { method: 'POST', body: formData })
      setProgress(80)

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'Upload failed')
      }

      setProgress(100)
      await new Promise((r) => setTimeout(r, 400))
      toast.success('Resume uploaded successfully')
      onUploadComplete()
      router.refresh()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed. Please try a PDF under 10MB.')
    } finally {
      setUploading(false)
      setProgress(0)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  const handleFile = (file: File | null | undefined) => {
    if (file) upload(file)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    handleFile(e.dataTransfer.files[0])
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setDragging(true)
  }

  const handleDragLeave = () => setDragging(false)

  return (
    <div
      className={`relative rounded-xl border-2 border-dashed transition-all duration-200 cursor-pointer mb-8 ${
        dragging
          ? 'border-[var(--accent)] bg-[var(--accent-glow)]'
          : 'border-[var(--border2)] bg-[var(--surface)] hover:border-[var(--accent)]/50 hover:bg-[var(--surface2)]'
      } ${uploading ? 'pointer-events-none' : ''}`}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onClick={() => !uploading && inputRef.current?.click()}
    >
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

      <div className="py-12 px-6 flex flex-col items-center gap-4 text-center">
        <div
          className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-colors ${
            dragging ? 'bg-[var(--accent)] text-white' : 'bg-[var(--surface2)] text-[var(--text2)]'
          }`}
        >
          {uploading ? (
            <FileText className="w-7 h-7" />
          ) : (
            <UploadCloud className="w-7 h-7" />
          )}
        </div>
        <div>
          <p className="font-medium text-[var(--text)] mb-1">
            {uploading ? 'Uploading...' : 'Drop your PDF here or click to upload'}
          </p>
          <p className="text-sm text-[var(--text2)]">
            {uploading ? 'Please wait' : 'PDF files only · Max 10MB'}
          </p>
        </div>

        {uploading && (
          <div className="w-full max-w-xs">
            <Progress value={progress} />
          </div>
        )}
      </div>
    </div>
  )
}
