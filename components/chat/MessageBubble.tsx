'use client'

import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { formatRelativeTime } from '@/lib/utils'
import { CheckCircle } from 'lucide-react'

export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  model?: string
  timestamp: Date
  applied?: boolean
}

interface MessageBubbleProps {
  message: Message
  onApply?: (text: string) => void
}

function ModelBadge({ model }: { model: string }) {
  if (model === 'gemini-2.5-flash') return null
  if (model === 'groq-llama-3.3-70b') return (
    <Badge variant="warning" className="text-[10px] px-1.5 py-0">✦ Llama</Badge>
  )
  if (model === 'cerebras-llama-3.1-70b') return (
    <Badge variant="accent" className="text-[10px] px-1.5 py-0">✦ Cerebras</Badge>
  )
  return null
}

export function MessageBubble({ message, onApply }: MessageBubbleProps) {
  const isUser = message.role === 'user'

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} gap-2 mb-3`}>
      <div className={`max-w-[85%] ${isUser ? 'order-1' : 'order-2'}`}>
        <div
          className={`rounded-xl px-3 py-2 text-sm leading-relaxed ${
            isUser
              ? 'bg-[var(--accent)] text-white rounded-br-sm'
              : 'bg-[var(--surface3)] text-[var(--text)] rounded-bl-sm'
          }`}
        >
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        </div>

        {/* Footer */}
        <div className={`flex items-center gap-1.5 mt-1 ${isUser ? 'justify-end' : 'justify-start'}`}>
          <span className="text-[10px] text-[var(--text3)]">
            {formatRelativeTime(message.timestamp.toISOString())}
          </span>
          {!isUser && message.model && <ModelBadge model={message.model} />}
        </div>

        {/* Apply button for AI messages */}
        {!isUser && onApply && !message.applied && (
          <Button
            variant="outline"
            size="sm"
            className="mt-1.5 h-6 text-xs gap-1 border-[var(--accent)]/30 text-[var(--accent)] hover:bg-[var(--accent-glow)]"
            onClick={() => onApply(message.content)}
          >
            <CheckCircle className="w-3 h-3" />
            Apply to Canvas
          </Button>
        )}
        {!isUser && message.applied && (
          <span className="text-[10px] text-[var(--green)] flex items-center gap-1 mt-1">
            <CheckCircle className="w-3 h-3" />
            Applied
          </span>
        )}
      </div>
    </div>
  )
}

export function TypingIndicator() {
  return (
    <div className="flex justify-start mb-3">
      <div className="bg-[var(--surface3)] rounded-xl rounded-bl-sm px-3 py-3">
        <div className="flex gap-1 items-center">
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--text3)] typing-dot" />
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--text3)] typing-dot" />
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--text3)] typing-dot" />
        </div>
      </div>
    </div>
  )
}
