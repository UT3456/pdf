'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { MessageBubble, TypingIndicator, type Message } from './MessageBubble'
import { QuickActions } from './QuickActions'
import { generateId, truncate } from '@/lib/utils'
import { Send, Sparkles, ChevronDown, ChevronUp } from 'lucide-react'

interface ChatPanelProps {
  documentId: string
  pageText: string
  onApplyText: (text: string) => void
  creditsRemaining: number
  onCreditsUpdate: (credits: number) => void
}

export function ChatPanel({
  documentId,
  pageText,
  onApplyText,
  creditsRemaining,
  onCreditsUpdate,
}: ChatPanelProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        "Hi! I'm your AI resume coach. Share the page text on the right, or ask me anything about improving your resume. I can rewrite sections, optimize for ATS, fix grammar, and more.",
      timestamp: new Date(),
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [appliedIds, setAppliedIds] = useState<Set<string>>(new Set())
  const [showPageText, setShowPageText] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages, loading, scrollToBottom])

  const sendMessage = async (text: string) => {
    if (!text.trim() || loading) return
    if (creditsRemaining <= 0) {
      toast.error('No credits remaining. Upgrade your plan to continue.', {
        action: { label: 'Upgrade', onClick: () => (window.location.href = '/pricing') },
      })
      return
    }

    const userMsg: Message = {
      id: generateId(),
      role: 'user',
      content: text.trim(),
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMsg])
    setInput('')
    setLoading(true)

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text.trim(),
          pageText,
          documentId,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        if (res.status === 402) {
          toast.error('No credits remaining. Upgrade your plan to continue.', {
            action: { label: 'Upgrade', onClick: () => (window.location.href = '/pricing') },
          })
          return
        }
        if (res.status === 429) {
          toast.error('Too many requests. Please wait a moment.')
          return
        }
        throw new Error(data.error || 'AI request failed')
      }

      const aiMsg: Message = {
        id: generateId(),
        role: 'assistant',
        content: data.response,
        model: data.model_used,
        timestamp: new Date(),
      }

      setMessages((prev) => [...prev, aiMsg])
      onCreditsUpdate(data.credits_remaining)

      if (data.credits_remaining < 5 && data.credits_remaining > 0) {
        toast.warning(`You have ${data.credits_remaining} credits remaining. Upgrade for more.`)
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'AI service temporarily unavailable')
    } finally {
      setLoading(false)
    }
  }

  const handleApply = (text: string, messageId: string) => {
    onApplyText(text)
    setAppliedIds((prev) => new Set([...prev, messageId]))
    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, applied: true } : m))
    )
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage(input)
    }
  }

  return (
    <div className="w-[340px] flex-shrink-0 border-l border-[var(--border)] bg-[var(--surface)] flex flex-col h-full">
      {/* Header */}
      <div className="h-10 border-b border-[var(--border)] flex items-center justify-between px-3 flex-shrink-0">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[var(--accent)]" />
          <span className="text-sm font-medium text-[var(--text)]">AI Assistant</span>
        </div>
        <span className="text-xs text-[var(--text3)] font-mono">{creditsRemaining} cr</span>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-3">
        {messages.map((msg) => (
          <MessageBubble
            key={msg.id}
            message={{ ...msg, applied: appliedIds.has(msg.id) }}
            onApply={
              msg.role === 'assistant'
                ? (text) => handleApply(text, msg.id)
                : undefined
            }
          />
        ))}
        {loading && <TypingIndicator />}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick actions */}
      <div className="py-2 border-t border-[var(--border)]">
        <QuickActions onAction={sendMessage} disabled={loading || creditsRemaining <= 0} />
      </div>

      {/* Input area */}
      <div className="p-3 border-t border-[var(--border)] flex-shrink-0">
        <div className="flex gap-2 items-end">
          <div className="flex-1 relative">
            <Textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask AI to improve your resume..."
              rows={1}
              className="min-h-[36px] max-h-24 py-2 pr-2 text-sm resize-none"
              style={{ fieldSizing: 'content' } as React.CSSProperties}
              disabled={loading || creditsRemaining <= 0}
            />
            <span className="absolute bottom-1.5 right-2 text-[9px] text-[var(--text3)] font-mono">
              {input.length}/1000
            </span>
          </div>
          <Button
            size="icon-sm"
            onClick={() => sendMessage(input)}
            disabled={!input.trim() || loading || creditsRemaining <= 0}
            className="flex-shrink-0 h-9 w-9"
          >
            <Send className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      {/* Page text collapsible */}
      <div className="border-t border-[var(--border)] flex-shrink-0">
        <button
          className="w-full flex items-center justify-between px-3 py-2 text-xs text-[var(--text3)] hover:text-[var(--text2)] hover:bg-[var(--surface2)] transition-colors"
          onClick={() => setShowPageText(!showPageText)}
        >
          <span>📄 Page Text Content</span>
          {showPageText ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
        {showPageText && (
          <div className="px-3 pb-3">
            <pre className="text-[10px] text-[var(--text3)] whitespace-pre-wrap break-words max-h-28 overflow-y-auto font-mono bg-[var(--surface2)] rounded p-2">
              {pageText || 'No text extracted from this page.'}
            </pre>
          </div>
        )}
      </div>
    </div>
  )
}
