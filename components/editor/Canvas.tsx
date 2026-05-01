'use client'

import { useEffect, useRef, useCallback, forwardRef, useImperativeHandle } from 'react'
import type { Canvas as FabricCanvas, FabricObject } from 'fabric'
import type { DocumentRow, EditRow } from '@/lib/supabase/types'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'

export type ToolMode = 'select' | 'text' | 'shape' | 'draw' | 'pan'
export type ShapeType = 'rect' | 'circle' | 'line'
export type ZoomLevel = 0.75 | 1 | 1.25 | 1.5

export interface CanvasHandle {
  undo: () => void
  redo: () => void
  getSelectedObject: () => FabricObject | null
  applyTextToCanvas: (text: string) => void
  getPageText: () => string
  exportToJSON: () => string
}

interface CanvasProps {
  document: DocumentRow
  pageNum: number
  tool: ToolMode
  shape: ShapeType
  zoom: ZoomLevel
  brushColor: string
  brushWidth: number
  onSaveStatusChange: (status: 'saved' | 'saving' | 'idle') => void
  onObjectSelected: (obj: FabricObject | null) => void
  onCanvasReady: () => void
}

const CANVAS_WIDTH = 595
const CANVAS_HEIGHT = 842

function getFileUrl(storagePath: string): string {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL
  return `${base}/storage/v1/object/authenticated/documents/${storagePath}`
}

export const EditorCanvas = forwardRef<CanvasHandle, CanvasProps>(function EditorCanvas(
  {
    document,
    pageNum,
    tool,
    shape,
    zoom,
    brushColor,
    brushWidth,
    onSaveStatusChange,
    onObjectSelected,
    onCanvasReady,
  },
  ref
) {
  const canvasElRef = useRef<HTMLCanvasElement>(null)
  const fabricRef = useRef<FabricCanvas | null>(null)
  const undoStackRef = useRef<string[]>([])
  const redoStackRef = useRef<string[]>([])
  const pageTextRef = useRef<string>('')
  const isPanningRef = useRef(false)
  const lastPanPointRef = useRef({ x: 0, y: 0 })
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isDrawingShapeRef = useRef(false)
  const shapeStartRef = useRef({ x: 0, y: 0 })
  const tempShapeRef = useRef<FabricObject | null>(null)
  const copiedObjectRef = useRef<FabricObject | null>(null)

  const pushSnapshot = useCallback(() => {
    if (!fabricRef.current) return
    const json = fabricRef.current.toJSON()
    undoStackRef.current.push(JSON.stringify(json))
    if (undoStackRef.current.length > 30) undoStackRef.current.shift()
    redoStackRef.current = []
  }, [])

  const scheduleSave = useCallback(() => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    saveTimerRef.current = setTimeout(async () => {
      if (!fabricRef.current) return
      onSaveStatusChange('saving')
      try {
        const json = fabricRef.current.toJSON()
        const supabase = createClient()
        await supabase.from('edits').upsert({
          document_id: document.id,
          page_num: pageNum,
          canvas_json: json,
          updated_at: new Date().toISOString(),
        }, { onConflict: 'document_id,page_num' })
        onSaveStatusChange('saved')
      } catch {
        onSaveStatusChange('idle')
      }
    }, 30000)
  }, [document.id, pageNum, onSaveStatusChange])

  const saveCurrentPage = useCallback(async () => {
    if (!fabricRef.current) return
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    onSaveStatusChange('saving')
    try {
      const json = fabricRef.current.toJSON()
      const supabase = createClient()
      await supabase.from('edits').upsert({
        document_id: document.id,
        page_num: pageNum,
        canvas_json: json,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'document_id,page_num' })
      onSaveStatusChange('saved')
    } catch {
      onSaveStatusChange('idle')
    }
  }, [document.id, pageNum, onSaveStatusChange])

  // Load page
  useEffect(() => {
    let cancelled = false

    const loadPage = async () => {
      const { Canvas, IText, Rect, Circle, Line, PencilBrush, loadSVGFromString } = await import('fabric')

      if (!canvasElRef.current) return

      // Destroy previous canvas
      if (fabricRef.current) {
        fabricRef.current.dispose()
        fabricRef.current = null
      }

      const canvas = new Canvas(canvasElRef.current, {
        width: CANVAS_WIDTH,
        height: CANVAS_HEIGHT,
        backgroundColor: '#ffffff',
        selection: true,
      })
      fabricRef.current = canvas
      if (cancelled) {
        canvas.dispose()
        return
      }

      // Load saved edits first
      const supabase = createClient()
      const { data: editData } = await supabase
        .from('edits')
        .select('canvas_json')
        .eq('document_id', document.id)
        .eq('page_num', pageNum)
        .single()

      if (editData?.canvas_json && !cancelled) {
        await canvas.loadFromJSON(editData.canvas_json)
        canvas.renderAll()
        onCanvasReady()
        scheduleSave()
        return
      }

      // Load PDF page as background
      try {
        const { getDocument, GlobalWorkerOptions } = await import('pdfjs-dist')
        GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'

        const { data: pdfUrl } = await supabase.storage
          .from('documents')
          .createSignedUrl(document.storage_path, 3600)

        if (!pdfUrl?.signedUrl || cancelled) return

        const pdfDoc = await getDocument(pdfUrl.signedUrl).promise
        const page = await pdfDoc.getPage(pageNum)

        const viewport = page.getViewport({ scale: 1.5 })
        const offscreen = window.document.createElement('canvas')
        offscreen.width = viewport.width
        offscreen.height = viewport.height
        const ctx = offscreen.getContext('2d')!

        await page.render({ canvas: offscreen, canvasContext: ctx, viewport }).promise

        if (cancelled) return

        const { FabricImage } = await import('fabric')
        const img = await FabricImage.fromURL(offscreen.toDataURL())
        img.set({
          left: 0,
          top: 0,
          scaleX: CANVAS_WIDTH / offscreen.width,
          scaleY: CANVAS_HEIGHT / offscreen.height,
          selectable: false,
          evented: false,
        })
        canvas.backgroundImage = img

        // Extract text items
        const textContent = await page.getTextContent()
        const textItems = textContent.items.filter(
          (item): item is import('pdfjs-dist/types/src/display/api').TextItem =>
            'str' in item && typeof (item as { str?: unknown }).str === 'string'
        )
        pageTextRef.current = textItems.map((item) => item.str).join(' ')

        for (const tx of textItems) {
          if (!tx.str.trim()) continue
          const [, , , scaleY, x, y] = tx.transform
          const fontSize = Math.abs(scaleY) * (CANVAS_HEIGHT / offscreen.height) * (viewport.scale > 0 ? 1 / viewport.scale * 1.5 : 1)
          const canvasX = x * (CANVAS_WIDTH / offscreen.width)
          const canvasY = CANVAS_HEIGHT - y * (CANVAS_HEIGHT / offscreen.height)

          const itext = new IText(tx.str, {
            left: canvasX,
            top: canvasY - fontSize,
            fontSize: Math.max(6, Math.min(72, Math.round(fontSize))),
            fontFamily: 'Arial',
            fill: '#000000',
            editable: true,
          })
          canvas.add(itext)
        }

        canvas.renderAll()
      } catch (err) {
        console.error('[Canvas] PDF load error:', err)
      }

      if (!cancelled) {
        onCanvasReady()
        scheduleSave()
        pushSnapshot()
      }
    }

    loadPage()
    return () => { cancelled = true }
  }, [document.id, document.storage_path, pageNum, scheduleSave, pushSnapshot, onCanvasReady])

  // Tool mode effects
  useEffect(() => {
    const canvas = fabricRef.current
    if (!canvas) return

    canvas.isDrawingMode = tool === 'draw'
    canvas.selection = tool === 'select'

    if (tool === 'draw') {
      const { PencilBrush } = require('fabric')
      const brush = new PencilBrush(canvas)
      brush.color = brushColor
      brush.width = brushWidth
      canvas.freeDrawingBrush = brush
    }

    canvas.defaultCursor = tool === 'pan' ? 'grab' : 'default'
  }, [tool, brushColor, brushWidth])

  // Canvas event handlers
  useEffect(() => {
    const canvas = fabricRef.current
    if (!canvas) return

    const onMouseDown = (opt: { e: MouseEvent }) => {
      const { e } = opt

      if (tool === 'pan') {
        isPanningRef.current = true
        lastPanPointRef.current = { x: e.clientX, y: e.clientY }
        canvas.defaultCursor = 'grabbing'
        return
      }

      if (tool === 'text' && !canvas.getActiveObject()) {
        const pointer = canvas.getScenePoint(e as unknown as import('fabric').TPointerEvent)
        import('fabric').then(({ IText }) => {
          const itext = new IText('Click to edit', {
            left: pointer.x,
            top: pointer.y,
            fontSize: 16,
            fontFamily: 'Arial',
            fill: '#000000',
          })
          canvas.add(itext)
          canvas.setActiveObject(itext)
          itext.enterEditing()
          itext.selectAll()
          canvas.renderAll()
          pushSnapshot()
          scheduleSave()
        })
      }

      if (tool === 'shape') {
        const pointer = canvas.getScenePoint(e as unknown as import('fabric').TPointerEvent)
        isDrawingShapeRef.current = true
        shapeStartRef.current = { x: pointer.x, y: pointer.y }
      }
    }

    const onMouseMove = (opt: { e: MouseEvent }) => {
      const { e } = opt

      if (tool === 'pan' && isPanningRef.current) {
        const dx = e.clientX - lastPanPointRef.current.x
        const dy = e.clientY - lastPanPointRef.current.y
        lastPanPointRef.current = { x: e.clientX, y: e.clientY }
        const vpt = canvas.viewportTransform
        if (vpt) {
          vpt[4] += dx
          vpt[5] += dy
          canvas.requestRenderAll()
        }
        return
      }

      if (tool === 'shape' && isDrawingShapeRef.current) {
        const pointer = canvas.getScenePoint(e as unknown as import('fabric').TPointerEvent)
        const start = shapeStartRef.current
        const w = Math.abs(pointer.x - start.x)
        const h = Math.abs(pointer.y - start.y)
        const left = Math.min(start.x, pointer.x)
        const top = Math.min(start.y, pointer.y)

        if (tempShapeRef.current) {
          canvas.remove(tempShapeRef.current)
          tempShapeRef.current = null
        }

        import('fabric').then(({ Rect, Circle, Line }) => {
          let obj: FabricObject | null = null
          if (shape === 'rect') {
            obj = new Rect({ left, top, width: w, height: h, fill: 'transparent', stroke: '#333', strokeWidth: 2 })
          } else if (shape === 'circle') {
            obj = new Circle({ left, top, radius: Math.max(w, h) / 2, fill: 'transparent', stroke: '#333', strokeWidth: 2 })
          } else if (shape === 'line') {
            obj = new Line([start.x, start.y, pointer.x, pointer.y], { stroke: '#333', strokeWidth: 2 })
          }
          if (obj) {
            canvas.add(obj)
            tempShapeRef.current = obj
            canvas.renderAll()
          }
        })
      }
    }

    const onMouseUp = () => {
      if (tool === 'pan') {
        isPanningRef.current = false
        canvas.defaultCursor = 'grab'
      }
      if (tool === 'shape' && isDrawingShapeRef.current) {
        isDrawingShapeRef.current = false
        if (tempShapeRef.current) {
          tempShapeRef.current = null
          pushSnapshot()
          scheduleSave()
        }
      }
    }

    const onSelectionCreated = (opt: { selected?: FabricObject[] }) => {
      const obj = opt.selected?.[0] ?? null
      onObjectSelected(obj)
    }

    const onSelectionUpdated = (opt: { selected?: FabricObject[] }) => {
      const obj = opt.selected?.[0] ?? null
      onObjectSelected(obj)
    }

    const onSelectionCleared = () => onObjectSelected(null)

    const onObjectModified = () => { pushSnapshot(); scheduleSave() }
    const onObjectAdded = () => scheduleSave()
    const onTextChanged = () => { pushSnapshot(); scheduleSave() }
    const onPathCreated = () => { pushSnapshot(); scheduleSave() }

    canvas.on('mouse:down', onMouseDown as (e: object) => void)
    canvas.on('mouse:move', onMouseMove as (e: object) => void)
    canvas.on('mouse:up', onMouseUp)
    canvas.on('selection:created', onSelectionCreated as (e: object) => void)
    canvas.on('selection:updated', onSelectionUpdated as (e: object) => void)
    canvas.on('selection:cleared', onSelectionCleared)
    canvas.on('object:modified', onObjectModified)
    canvas.on('object:added', onObjectAdded)
    canvas.on('text:changed', onTextChanged)
    canvas.on('path:created', onPathCreated)

    return () => {
      canvas.off('mouse:down', onMouseDown as (e: object) => void)
      canvas.off('mouse:move', onMouseMove as (e: object) => void)
      canvas.off('mouse:up', onMouseUp)
      canvas.off('selection:created', onSelectionCreated as (e: object) => void)
      canvas.off('selection:updated', onSelectionUpdated as (e: object) => void)
      canvas.off('selection:cleared', onSelectionCleared)
      canvas.off('object:modified', onObjectModified)
      canvas.off('object:added', onObjectAdded)
      canvas.off('text:changed', onTextChanged)
      canvas.off('path:created', onPathCreated)
    }
  }, [tool, shape, pushSnapshot, scheduleSave, onObjectSelected])

  // Zoom
  useEffect(() => {
    const canvas = fabricRef.current
    if (!canvas) return
    const center = canvas.getCenterPoint()
    canvas.zoomToPoint(center, zoom)
  }, [zoom])

  // Mouse wheel zoom
  useEffect(() => {
    const canvas = fabricRef.current
    if (!canvas) return

    const onWheel = (opt: { e: WheelEvent }) => {
      const { e } = opt
      if (!e.ctrlKey) return
      e.preventDefault()
      let z = canvas.getZoom()
      z *= 0.999 ** e.deltaY
      z = Math.max(0.5, Math.min(3, z))
      import('fabric').then(({ Point }) => canvas.zoomToPoint(new Point(e.offsetX, e.offsetY), z))
    }

    canvas.on('mouse:wheel', onWheel as (e: object) => void)
    return () => canvas.off('mouse:wheel', onWheel as (e: object) => void)
  }, [])

  // Keyboard shortcuts
  useEffect(() => {
    const canvas = fabricRef.current
    if (!canvas) return

    const onKeyDown = async (e: KeyboardEvent) => {
      if (!canvas) return

      const activeObj = canvas.getActiveObject()
      const isEditing = (activeObj as { isEditing?: boolean } | null)?.isEditing

      if (isEditing) return

      const ctrl = e.ctrlKey || e.metaKey

      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (activeObj) {
          canvas.remove(activeObj)
          canvas.discardActiveObject()
          canvas.renderAll()
          pushSnapshot()
          scheduleSave()
        }
        return
      }

      if (ctrl && e.key === 'z') {
        e.preventDefault()
        // Undo
        if (undoStackRef.current.length > 0) {
          const current = JSON.stringify(canvas.toJSON())
          redoStackRef.current.push(current)
          const prev = undoStackRef.current.pop()!
          await canvas.loadFromJSON(JSON.parse(prev))
          canvas.renderAll()
          scheduleSave()
        }
        return
      }

      if (ctrl && (e.key === 'y' || (e.shiftKey && e.key === 'Z'))) {
        e.preventDefault()
        // Redo
        if (redoStackRef.current.length > 0) {
          const current = JSON.stringify(canvas.toJSON())
          undoStackRef.current.push(current)
          const next = redoStackRef.current.pop()!
          await canvas.loadFromJSON(JSON.parse(next))
          canvas.renderAll()
          scheduleSave()
        }
        return
      }

      if (ctrl && e.key === 'd') {
        e.preventDefault()
        if (activeObj) {
          const cloned = await activeObj.clone()
          cloned.set({ left: (activeObj.left ?? 0) + 20, top: (activeObj.top ?? 0) + 20 })
          canvas.add(cloned)
          canvas.setActiveObject(cloned)
          canvas.renderAll()
          pushSnapshot()
          scheduleSave()
        }
        return
      }

      if (ctrl && e.key === 'c') {
        if (activeObj) copiedObjectRef.current = activeObj
        return
      }

      if (ctrl && e.key === 'v') {
        e.preventDefault()
        if (copiedObjectRef.current) {
          const cloned = await copiedObjectRef.current.clone()
          cloned.set({ left: (copiedObjectRef.current.left ?? 0) + 20, top: (copiedObjectRef.current.top ?? 0) + 20 })
          canvas.add(cloned)
          canvas.setActiveObject(cloned)
          canvas.renderAll()
          pushSnapshot()
          scheduleSave()
        }
        return
      }

      if (ctrl && e.key === 'a') {
        e.preventDefault()
        canvas.discardActiveObject()
        const { ActiveSelection } = await import('fabric')
        const allObjs = canvas.getObjects()
        if (allObjs.length > 0) {
          const sel = new ActiveSelection(allObjs, { canvas })
          canvas.setActiveObject(sel)
          canvas.renderAll()
        }
        return
      }

      if (e.key === 'Escape') {
        canvas.discardActiveObject()
        canvas.renderAll()
        return
      }

      // Arrow nudge
      const nudge = e.shiftKey ? 10 : 1
      if (activeObj && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        e.preventDefault()
        const { left = 0, top = 0 } = activeObj
        if (e.key === 'ArrowLeft') activeObj.set({ left: left - nudge })
        if (e.key === 'ArrowRight') activeObj.set({ left: left + nudge })
        if (e.key === 'ArrowUp') activeObj.set({ top: top - nudge })
        if (e.key === 'ArrowDown') activeObj.set({ top: top + nudge })
        activeObj.setCoords()
        canvas.renderAll()
        scheduleSave()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [pushSnapshot, scheduleSave])

  // Expose methods
  useImperativeHandle(ref, () => ({
    undo: async () => {
      const canvas = fabricRef.current
      if (!canvas || undoStackRef.current.length === 0) return
      const current = JSON.stringify(canvas.toJSON())
      redoStackRef.current.push(current)
      const prev = undoStackRef.current.pop()!
      await canvas.loadFromJSON(JSON.parse(prev))
      canvas.renderAll()
      scheduleSave()
    },
    redo: async () => {
      const canvas = fabricRef.current
      if (!canvas || redoStackRef.current.length === 0) return
      const current = JSON.stringify(canvas.toJSON())
      undoStackRef.current.push(current)
      const next = redoStackRef.current.pop()!
      await canvas.loadFromJSON(JSON.parse(next))
      canvas.renderAll()
      scheduleSave()
    },
    getSelectedObject: () => fabricRef.current?.getActiveObject() ?? null,
    applyTextToCanvas: (text: string) => {
      const canvas = fabricRef.current
      if (!canvas) return
      import('fabric').then(({ IText }) => {
        const active = canvas.getActiveObject()
        if (active?.type === 'i-text' || active?.type === 'text') {
          (active as { set: (key: string, val: string) => void }).set('text', text)
          canvas.renderAll()
        } else {
          const itext = new IText(text, {
            left: 100,
            top: 100,
            fontSize: 16,
            fontFamily: 'Arial',
            fill: '#000000',
          })
          canvas.add(itext)
          canvas.setActiveObject(itext)
          canvas.renderAll()
        }
        pushSnapshot()
        scheduleSave()
        toast.success('Applied to canvas')
      })
    },
    getPageText: () => pageTextRef.current,
    exportToJSON: () => JSON.stringify(fabricRef.current?.toJSON() ?? {}),
  }))

  // Save on unmount
  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
      saveCurrentPage()
    }
  }, [saveCurrentPage])

  return (
    <div
      className="flex items-center justify-center w-full h-full overflow-hidden"
      style={{ background: 'var(--surface3)' }}
    >
      <div
        style={{
          transform: `scale(${zoom})`,
          transformOrigin: 'center center',
          boxShadow: '0 8px 40px rgba(0,0,0,0.4)',
        }}
      >
        <canvas ref={canvasElRef} />
      </div>
    </div>
  )
})
