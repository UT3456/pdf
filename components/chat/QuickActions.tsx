'use client'

const ACTIONS = [
  { label: '✨ Improve Summary', prompt: 'Improve my professional summary to be more compelling and impactful.' },
  { label: '📈 Make More Senior', prompt: 'Rewrite this content to sound more senior and experienced.' },
  { label: '✅ Fix Grammar', prompt: 'Fix any grammar, spelling, and punctuation errors in this resume content.' },
  { label: '🎯 ATS Optimize', prompt: 'Optimize this resume content for ATS (Applicant Tracking Systems). Use industry-standard keywords and action verbs.' },
  { label: '💼 Add Skills', prompt: 'Suggest relevant technical and soft skills I should add based on the resume content.' },
  { label: '✂️ Make Concise', prompt: 'Make this resume more concise by removing unnecessary words while keeping all key information.' },
]

interface QuickActionsProps {
  onAction: (prompt: string) => void
  disabled?: boolean
}

export function QuickActions({ onAction, disabled }: QuickActionsProps) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1 px-3 scrollbar-none" style={{ scrollbarWidth: 'none' }}>
      {ACTIONS.map((action) => (
        <button
          key={action.label}
          onClick={() => onAction(action.prompt)}
          disabled={disabled}
          className="flex-shrink-0 px-2.5 py-1 rounded-full border border-[var(--border)] bg-[var(--surface2)] text-[var(--text2)] text-xs hover:border-[var(--accent)]/50 hover:text-[var(--text)] hover:bg-[var(--surface3)] transition-all disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap"
        >
          {action.label}
        </button>
      ))}
    </div>
  )
}
