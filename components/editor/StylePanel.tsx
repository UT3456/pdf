'use client'

import { useEffect, useState, useCallback } from 'react'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { Bold, Italic, Underline, AlignLeft, AlignCenter, AlignRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { FabricObject } from 'fabric'

const FONTS = [
  'Arial', 'Georgia', 'Times New Roman', 'Helvetica', 'Courier New', 'Verdana',
]

interface StylePanelProps {
  selectedObject: FabricObject | null
  onUpdate: (props: Record<string, unknown>) => void
}

export function StylePanel({ selectedObject, onUpdate }: StylePanelProps) {
  const [fontFamily, setFontFamily] = useState('Arial')
  const [fontSize, setFontSize] = useState(16)
  const [bold, setBold] = useState(false)
  const [italic, setItalic] = useState(false)
  const [underline, setUnderline] = useState(false)
  const [color, setColor] = useState('#000000')
  const [bgColor, setBgColor] = useState('#ffffff')
  const [align, setAlign] = useState<'left' | 'center' | 'right'>('left')

  const syncFromObject = useCallback(() => {
    if (!selectedObject) return
    const obj = selectedObject as unknown as Record<string, unknown>
    setFontFamily((obj.fontFamily as string) || 'Arial')
    setFontSize((obj.fontSize as number) || 16)
    setBold(obj.fontWeight === 'bold')
    setItalic(obj.fontStyle === 'italic')
    setUnderline(!!(obj.underline))
    setColor((obj.fill as string) || '#000000')
    setBgColor((obj.backgroundColor as string) || '#ffffff')
    setAlign((obj.textAlign as 'left' | 'center' | 'right') || 'left')
  }, [selectedObject])

  useEffect(() => {
    syncFromObject()
  }, [syncFromObject])

  if (!selectedObject) return null

  const isText = selectedObject.type === 'i-text' || selectedObject.type === 'text'

  const apply = (props: Record<string, unknown>) => {
    onUpdate(props)
    syncFromObject()
  }

  return (
    <TooltipProvider delayDuration={200}>
      <div className="absolute z-30 flex items-center gap-1 bg-[var(--surface)] border border-[var(--border)] rounded-lg shadow-lg px-2 py-1.5 top-16 left-1/2 -translate-x-1/2 flex-wrap">
        {isText && (
          <>
            {/* Font family */}
            <Select value={fontFamily} onValueChange={(v) => apply({ fontFamily: v })}>
              <SelectTrigger className="h-7 w-32 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FONTS.map((f) => (
                  <SelectItem key={f} value={f} style={{ fontFamily: f }}>
                    {f}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Font size */}
            <input
              type="number"
              min={6}
              max={72}
              value={fontSize}
              onChange={(e) => {
                const v = parseInt(e.target.value, 10)
                if (!isNaN(v)) apply({ fontSize: Math.max(6, Math.min(72, v)) })
              }}
              className="h-7 w-12 text-xs bg-[var(--surface2)] border border-[var(--border)] rounded px-1 text-[var(--text)] text-center"
            />

            <div className="w-px h-5 bg-[var(--border)] mx-0.5" />

            {/* Bold */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className={cn(bold && 'bg-[var(--accent-glow)] text-[var(--accent)]')}
                  onClick={() => apply({ fontWeight: bold ? 'normal' : 'bold' })}
                >
                  <Bold className="w-3.5 h-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Bold</TooltipContent>
            </Tooltip>

            {/* Italic */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className={cn(italic && 'bg-[var(--accent-glow)] text-[var(--accent)]')}
                  onClick={() => apply({ fontStyle: italic ? 'normal' : 'italic' })}
                >
                  <Italic className="w-3.5 h-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Italic</TooltipContent>
            </Tooltip>

            {/* Underline */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className={cn(underline && 'bg-[var(--accent-glow)] text-[var(--accent)]')}
                  onClick={() => apply({ underline: !underline })}
                >
                  <Underline className="w-3.5 h-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Underline</TooltipContent>
            </Tooltip>

            <div className="w-px h-5 bg-[var(--border)] mx-0.5" />

            {/* Text color */}
            <Tooltip>
              <TooltipTrigger asChild>
                <label className="relative cursor-pointer h-7 w-7 flex items-center justify-center rounded hover:bg-[var(--surface2)]">
                  <span className="text-xs font-bold" style={{ color }}>A</span>
                  <input
                    type="color"
                    value={color}
                    onChange={(e) => apply({ fill: e.target.value })}
                    className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                  />
                </label>
              </TooltipTrigger>
              <TooltipContent>Text Color</TooltipContent>
            </Tooltip>

            {/* Bg color */}
            <Tooltip>
              <TooltipTrigger asChild>
                <label className="relative cursor-pointer h-7 w-7 flex items-center justify-center rounded hover:bg-[var(--surface2)]">
                  <span
                    className="w-3 h-3 rounded-sm border border-[var(--border)]"
                    style={{ background: bgColor }}
                  />
                  <input
                    type="color"
                    value={bgColor}
                    onChange={(e) => apply({ backgroundColor: e.target.value })}
                    className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                  />
                </label>
              </TooltipTrigger>
              <TooltipContent>Background Color</TooltipContent>
            </Tooltip>

            <div className="w-px h-5 bg-[var(--border)] mx-0.5" />

            {/* Alignment */}
            {(['left', 'center', 'right'] as const).map((a) => {
              const Icon = a === 'left' ? AlignLeft : a === 'center' ? AlignCenter : AlignRight
              return (
                <Tooltip key={a}>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className={cn(align === a && 'bg-[var(--accent-glow)] text-[var(--accent)]')}
                      onClick={() => apply({ textAlign: a })}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Align {a}</TooltipContent>
                </Tooltip>
              )
            })}
          </>
        )}

        {/* Shape fill/stroke for non-text objects */}
        {!isText && (
          <>
            <Tooltip>
              <TooltipTrigger asChild>
                <label className="relative cursor-pointer h-7 px-2 flex items-center gap-1.5 rounded hover:bg-[var(--surface2)] text-xs text-[var(--text2)]">
                  Fill
                  <span
                    className="w-3 h-3 rounded-sm border border-[var(--border)]"
                    style={{ background: color }}
                  />
                  <input
                    type="color"
                    value={color}
                    onChange={(e) => apply({ fill: e.target.value })}
                    className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                  />
                </label>
              </TooltipTrigger>
              <TooltipContent>Fill Color</TooltipContent>
            </Tooltip>
          </>
        )}
      </div>
    </TooltipProvider>
  )
}
