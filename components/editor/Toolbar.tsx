'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { Badge } from '@/components/ui/badge'
import {
  ArrowLeft, MousePointer2, Type, Square, Pen, Hand,
  ZoomIn, ZoomOut, ChevronLeft, ChevronRight,
  Undo2, Redo2, Download
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { ToolMode, ZoomLevel } from './Canvas'

interface ToolbarProps {
  documentName: string
  onDocumentNameChange: (name: string) => void
  tool: ToolMode
  onToolChange: (tool: ToolMode) => void
  zoom: ZoomLevel
  onZoomChange: (zoom: ZoomLevel) => void
  pageNum: number
  pageCount: number
  onPageChange: (page: number) => void
  onUndo: () => void
  onRedo: () => void
  onExport: () => void
  exporting: boolean
  credits: number
}

const ZOOM_LEVELS: ZoomLevel[] = [0.75, 1, 1.25, 1.5]
const ZOOM_LABELS: Record<ZoomLevel, string> = {
  0.75: '75%',
  1: '100%',
  1.25: '125%',
  1.5: '150%',
}

const TOOLS: { id: ToolMode; icon: React.ComponentType<{ className?: string }>; label: string }[] = [
  { id: 'select', icon: MousePointer2, label: 'Select (V)' },
  { id: 'text', icon: Type, label: 'Add Text (T)' },
  { id: 'shape', icon: Square, label: 'Add Shape (S)' },
  { id: 'draw', icon: Pen, label: 'Draw (D)' },
  { id: 'pan', icon: Hand, label: 'Pan (H)' },
]

export function EditorToolbar({
  documentName,
  onDocumentNameChange,
  tool,
  onToolChange,
  zoom,
  onZoomChange,
  pageNum,
  pageCount,
  onPageChange,
  onUndo,
  onRedo,
  onExport,
  exporting,
  credits,
}: ToolbarProps) {
  return (
    <TooltipProvider delayDuration={300}>
      <div
        className="h-12 flex items-center gap-1 px-2 border-b border-[var(--border)] bg-[var(--surface)] flex-shrink-0 overflow-x-auto"
        style={{ minWidth: 0 }}
      >
        {/* Back button */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Link href="/dashboard">
              <Button variant="ghost" size="icon-sm">
                <ArrowLeft className="w-4 h-4" />
              </Button>
            </Link>
          </TooltipTrigger>
          <TooltipContent>Back to Dashboard</TooltipContent>
        </Tooltip>

        {/* Document name */}
        <input
          type="text"
          value={documentName}
          onChange={(e) => onDocumentNameChange(e.target.value)}
          className="bg-transparent text-sm font-medium text-[var(--text)] border-none outline-none focus:bg-[var(--surface2)] rounded px-2 py-0.5 max-w-36 truncate"
          onBlur={(e) => onDocumentNameChange(e.target.value)}
        />

        <div className="w-px h-5 bg-[var(--border)] mx-1 flex-shrink-0" />

        {/* Tool buttons */}
        <div className="flex items-center gap-0.5">
          {TOOLS.map(({ id, icon: Icon, label }) => (
            <Tooltip key={id}>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => onToolChange(id)}
                  className={cn(
                    tool === id && 'bg-[var(--accent-glow)] text-[var(--accent)]'
                  )}
                >
                  <Icon className="w-4 h-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>{label}</TooltipContent>
            </Tooltip>
          ))}
        </div>

        <div className="w-px h-5 bg-[var(--border)] mx-1 flex-shrink-0" />

        {/* Zoom */}
        <div className="flex items-center gap-0.5">
          {ZOOM_LEVELS.map((z) => (
            <Button
              key={z}
              variant="ghost"
              size="sm"
              className={cn(
                'h-7 px-2 text-xs font-mono',
                zoom === z && 'bg-[var(--accent-glow)] text-[var(--accent)]'
              )}
              onClick={() => onZoomChange(z)}
            >
              {ZOOM_LABELS[z]}
            </Button>
          ))}
        </div>

        <div className="w-px h-5 bg-[var(--border)] mx-1 flex-shrink-0" />

        {/* Page navigation */}
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={pageNum <= 1}
            onClick={() => onPageChange(pageNum - 1)}
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <span className="text-xs text-[var(--text2)] font-mono whitespace-nowrap px-1">
            {pageNum} / {pageCount}
          </span>
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={pageNum >= pageCount}
            onClick={() => onPageChange(pageNum + 1)}
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>

        <div className="w-px h-5 bg-[var(--border)] mx-1 flex-shrink-0" />

        {/* Undo/Redo */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon-sm" onClick={onUndo}>
              <Undo2 className="w-4 h-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Undo (Ctrl+Z)</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon-sm" onClick={onRedo}>
              <Redo2 className="w-4 h-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Redo (Ctrl+Y)</TooltipContent>
        </Tooltip>

        <div className="flex-1" />

        {/* Credits */}
        <span className="text-xs text-[var(--text3)] font-mono whitespace-nowrap hidden sm:block">
          {credits} credits
        </span>

        {/* Export */}
        <Button
          size="sm"
          className="gap-1.5 bg-[var(--green)] text-[var(--bg)] hover:bg-[var(--green)]/90 flex-shrink-0"
          onClick={onExport}
          loading={exporting}
        >
          <Download className="w-4 h-4" />
          <span className="hidden sm:block">Download PDF</span>
        </Button>
      </div>
    </TooltipProvider>
  )
}
