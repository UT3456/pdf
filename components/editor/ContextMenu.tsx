'use client'

import { useEffect, useRef } from 'react'
import { Copy, Trash2, ArrowUp, ArrowDown, Lock, Unlock, AlignStartVertical } from 'lucide-react'
import type { FabricObject, Canvas as FabricCanvas } from 'fabric'

interface ContextMenuProps {
  x: number
  y: number
  object: FabricObject
  canvas: FabricCanvas
  onClose: () => void
  onDelete: () => void
  onDuplicate: () => void
}

interface MenuItem {
  label: string
  icon?: React.ComponentType<{ className?: string }>
  action: () => void
  danger?: boolean
  separator?: never
}

interface SeparatorItem {
  separator: true
  label?: never
  icon?: never
  action?: never
  danger?: never
}

type MenuEntry = MenuItem | SeparatorItem

export function ContextMenu({ x, y, object, canvas, onClose, onDelete, onDuplicate }: ContextMenuProps) {
  const ref = useRef<HTMLDivElement>(null)
  const isText = object.type === 'i-text' || object.type === 'text'
  const isLocked = !object.selectable

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose()
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleKey)
    }
  }, [onClose])

  const items: MenuEntry[] = [
    ...(isText ? [{ label: 'Edit Text', action: () => { (object as { enterEditing?: () => void }).enterEditing?.(); onClose() } } as MenuItem] : []),
    { label: 'Duplicate', icon: Copy, action: () => { onDuplicate(); onClose() } } as MenuItem,
    { separator: true },
    { label: 'Bring to Front', icon: ArrowUp, action: () => { canvas.bringObjectToFront(object); canvas.renderAll(); onClose() } } as MenuItem,
    { label: 'Bring Forward', action: () => { canvas.bringObjectForward(object, true); canvas.renderAll(); onClose() } } as MenuItem,
    { label: 'Send Backward', action: () => { canvas.sendObjectBackwards(object, true); canvas.renderAll(); onClose() } } as MenuItem,
    { label: 'Send to Back', icon: ArrowDown, action: () => { canvas.sendObjectToBack(object); canvas.renderAll(); onClose() } } as MenuItem,
    {
      label: isLocked ? 'Unlock Object' : 'Lock Object',
      icon: isLocked ? Unlock : Lock,
      action: () => {
        object.set({ selectable: isLocked, evented: isLocked, lockMovementX: !isLocked, lockMovementY: !isLocked })
        canvas.renderAll()
        onClose()
      },
    } as MenuItem,
    { separator: true },
    { label: 'Delete', icon: Trash2, action: () => { onDelete(); onClose() }, danger: true } as MenuItem,
  ]

  return (
    <div
      ref={ref}
      className="fixed z-50 min-w-44 rounded-lg border border-[var(--border)] bg-[var(--surface)] shadow-xl py-1 text-sm"
      style={{ left: x, top: y }}
    >
      {items.map((item, i) => {
        if ('separator' in item && item.separator) {
          return <div key={i} className="my-1 h-px bg-[var(--border)]" />
        }
        const Icon = item.icon
        return (
          <button
            key={item.label}
            onClick={item.action}
            className={`w-full text-left flex items-center gap-2 px-3 py-1.5 hover:bg-[var(--surface2)] transition-colors ${
              item.danger ? 'text-[var(--red)]' : 'text-[var(--text)]'
            }`}
          >
            {Icon && <Icon className="w-3.5 h-3.5 flex-shrink-0 text-[var(--text3)]" />}
            {item.label}
          </button>
        )
      })}
    </div>
  )
}
