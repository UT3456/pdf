'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { EditorCanvas, type CanvasHandle, type ToolMode, type ShapeType, type ZoomLevel } from '@/components/editor/Canvas'
import { EditorToolbar } from '@/components/editor/Toolbar'
import { PageThumbnails } from '@/components/editor/PageThumbnails'
import { StylePanel } from '@/components/editor/StylePanel'
import { ContextMenu } from '@/components/editor/ContextMenu'
import { ChatPanel } from '@/components/chat/ChatPanel'
import { createClient } from '@/lib/supabase/client'
import type { DocumentRow, UserRow } from '@/lib/supabase/types'
import type { FabricObject, Canvas as FabricCanvas } from 'fabric'

type SaveStatus = 'idle' | 'saving' | 'saved'

export default function EditorPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter()
  const canvasRef = useRef<CanvasHandle>(null)

  const [docId, setDocId] = useState<string | null>(null)
  const [document, setDocument] = useState<DocumentRow | null>(null)
  const [user, setUser] = useState<UserRow | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Editor state
  const [tool, setTool] = useState<ToolMode>('select')
  const [shape, setShape] = useState<ShapeType>('rect')
  const [zoom, setZoom] = useState<ZoomLevel>(1)
  const [pageNum, setPageNum] = useState(1)
  const [brushColor, setBrushColor] = useState('#000000')
  const [brushWidth, setBrushWidth] = useState(3)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle')
  const [exporting, setExporting] = useState(false)
  const [selectedObject, setSelectedObject] = useState<FabricObject | null>(null)
  const [credits, setCredits] = useState(0)
  const [documentName, setDocumentName] = useState('')

  // Context menu
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; obj: FabricObject } | null>(null)
  const fabricRef = useRef<FabricCanvas | null>(null)

  // Resolve params
  useEffect(() => {
    params.then((p) => setDocId(p.id))
  }, [params])

  // Fetch document and user
  useEffect(() => {
    if (!docId) return
    const fetch = async () => {
      const supabase = createClient()
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { router.push('/sign-in'); return }

      const [{ data: doc, error: docErr }, { data: userData }] = await Promise.all([
        supabase.from('documents').select('*').eq('id', docId).single(),
        supabase.from('users').select('*').eq('id', session.user.id).single(),
      ])

      if (docErr || !doc) {
        setError('Document not found or you do not have access.')
        setLoading(false)
        return
      }

      setDocument(doc)
      setDocumentName(doc.file_name)
      setUser(userData)
      setCredits(userData?.credits_remaining ?? 0)
      setLoading(false)
    }
    fetch()
  }, [docId, router])

  const handlePageChange = async (newPage: number) => {
    setPageNum(newPage)
    setSelectedObject(null)
  }

  const handleExport = async () => {
    if (!docId) return
    setExporting(true)
    try {
      const res = await window.fetch(`/api/pdf/export/${docId}`)
      if (!res.ok) throw new Error('Export failed')
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = window.document.createElement('a')
      a.href = url
      a.download = `${documentName.replace('.pdf', '')}-edited.pdf`
      a.click()
      URL.revokeObjectURL(url)
      toast.success('Resume downloaded successfully')
    } catch {
      toast.error('Export failed. Please try again.')
    } finally {
      setExporting(false)
    }
  }

  const handleDocumentNameChange = async (name: string) => {
    setDocumentName(name)
    if (!docId) return
    const supabase = createClient()
    await supabase.from('documents').update({ file_name: name }).eq('id', docId)
  }

  const handleUpdateSelectedObject = useCallback((props: Record<string, unknown>) => {
    const obj = selectedObject
    if (!obj) return
    obj.set(props)
    ;(obj.canvas as FabricCanvas | null)?.renderAll()
  }, [selectedObject])

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-[var(--bg)]">
        <div className="flex flex-col items-center gap-3">
          <svg className="animate-spin w-8 h-8 text-[var(--accent)]" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <p className="text-[var(--text2)] text-sm">Loading editor...</p>
        </div>
      </div>
    )
  }

  if (error || !document) {
    return (
      <div className="h-screen flex items-center justify-center bg-[var(--bg)]">
        <div className="text-center">
          <p className="text-[var(--red)] mb-4">{error ?? 'Document not found'}</p>
          <a href="/dashboard" className="text-[var(--accent)] hover:underline text-sm">← Back to Dashboard</a>
        </div>
      </div>
    )
  }

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-[var(--bg)]" style={{ paddingTop: '56px' }}>
      {/* Toolbar */}
      <EditorToolbar
        documentName={documentName}
        onDocumentNameChange={handleDocumentNameChange}
        tool={tool}
        onToolChange={setTool}
        zoom={zoom}
        onZoomChange={setZoom}
        pageNum={pageNum}
        pageCount={document.page_count}
        onPageChange={handlePageChange}
        onUndo={() => canvasRef.current?.undo()}
        onRedo={() => canvasRef.current?.redo()}
        onExport={handleExport}
        exporting={exporting}
        credits={credits}
      />

      {/* Three-panel layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left: page thumbnails */}
        <PageThumbnails
          document={document}
          currentPage={pageNum}
          onPageSelect={handlePageChange}
        />

        {/* Center: canvas */}
        <div className="relative flex-1 overflow-hidden">
          {/* Style panel floated over canvas */}
          {selectedObject && (
            <StylePanel
              selectedObject={selectedObject}
              onUpdate={handleUpdateSelectedObject}
            />
          )}

          <EditorCanvas
            ref={canvasRef}
            document={document}
            pageNum={pageNum}
            tool={tool}
            shape={shape}
            zoom={zoom}
            brushColor={brushColor}
            brushWidth={brushWidth}
            onSaveStatusChange={setSaveStatus}
            onObjectSelected={setSelectedObject}
            onCanvasReady={() => {}}
          />

          {/* Status bar */}
          <div className="absolute bottom-0 left-0 right-0 h-6 bg-[var(--surface)]/90 border-t border-[var(--border)] flex items-center justify-between px-3 text-[10px] font-mono text-[var(--text3)]">
            <span>
              {selectedObject
                ? `X: ${Math.round((selectedObject.left ?? 0))} Y: ${Math.round((selectedObject.top ?? 0))} W: ${Math.round((selectedObject.width ?? 0))} H: ${Math.round((selectedObject.height ?? 0))}`
                : 'No selection'}
            </span>
            <span className={saveStatus === 'saved' ? 'text-[var(--green)]' : saveStatus === 'saving' ? 'text-[var(--yellow)]' : ''}>
              {saveStatus === 'saved' ? '✓ Saved' : saveStatus === 'saving' ? 'Saving...' : ''}
            </span>
            <span>Zoom: {Math.round(zoom * 100)}%</span>
          </div>
        </div>

        {/* Right: chat panel */}
        <ChatPanel
          documentId={document.id}
          pageText={canvasRef.current?.getPageText() ?? ''}
          onApplyText={(text) => canvasRef.current?.applyTextToCanvas(text)}
          creditsRemaining={credits}
          onCreditsUpdate={setCredits}
        />
      </div>

      {/* Context menu */}
      {contextMenu && document && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          object={contextMenu.obj}
          canvas={contextMenu.obj.canvas as FabricCanvas}
          onClose={() => setContextMenu(null)}
          onDelete={() => {
            contextMenu.obj.canvas?.remove(contextMenu.obj)
            contextMenu.obj.canvas?.renderAll()
            setSelectedObject(null)
          }}
          onDuplicate={async () => {
            const cloned = await contextMenu.obj.clone()
            cloned.set({ left: (contextMenu.obj.left ?? 0) + 20, top: (contextMenu.obj.top ?? 0) + 20 })
            contextMenu.obj.canvas?.add(cloned)
            contextMenu.obj.canvas?.renderAll()
          }}
        />
      )}
    </div>
  )
}
