'use client'

import { useState } from 'react'
import { ChevronDown } from 'lucide-react'

interface FAQItem {
  question: string
  answer: string
}

const faqs: FAQItem[] = [
  {
    question: 'What file formats does ResumeForge support?',
    answer:
      'ResumeForge currently supports PDF files up to 10MB. We render your PDF perfectly and overlay an editable canvas on top, preserving your original formatting while giving you full control to modify any element.',
  },
  {
    question: 'How does the AI credit system work?',
    answer:
      'Each AI message you send to the chat panel costs 1 credit. Free plans get 10 credits to start. Starter gets 100/month, Pro gets 500/month, and Team gets 2000/month shared across seats. Credits reset at the start of each billing period.',
  },
  {
    question: 'Can I edit text that was already in my PDF?',
    answer:
      'Yes! ResumeForge uses PDF.js to extract all text from your document and places each text block as an editable element on the canvas. You can reposition, resize, restyle, or rewrite any text directly in the editor.',
  },
  {
    question: 'Will the exported PDF look exactly like what I see in the editor?',
    answer:
      'The exported PDF faithfully reproduces your edits using pdf-lib. Text, shapes, and styling are all preserved. For best results, use standard fonts (Arial, Georgia, Times New Roman) which are embedded in the export.',
  },
  {
    question: 'How do I cancel my subscription?',
    answer:
      'You can cancel anytime from Settings → Subscription → Cancel subscription. Your plan stays active until the end of your current billing period. After that, you\'ll revert to the Free plan with 10 credits.',
  },
  {
    question: 'Is my resume data kept private and secure?',
    answer:
      'Absolutely. Your PDF files are stored in private, encrypted Supabase Storage buckets with strict row-level security. Only you can access your documents. We never use your resume data to train AI models.',
  },
]

export function FAQ() {
  const [open, setOpen] = useState<number | null>(null)

  return (
    <section className="py-24 px-4">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="font-display text-4xl font-bold text-[var(--text)] mb-4">
            Frequently asked questions
          </h2>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, i) => (
            <div
              key={i}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden"
            >
              <button
                className="w-full text-left px-6 py-4 flex items-center justify-between gap-4 hover:bg-[var(--surface2)] transition-colors"
                onClick={() => setOpen(open === i ? null : i)}
              >
                <span className="font-medium text-[var(--text)]">{faq.question}</span>
                <ChevronDown
                  className={`w-5 h-5 text-[var(--text3)] flex-shrink-0 transition-transform duration-200 ${
                    open === i ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {open === i && (
                <div className="px-6 pb-4 text-[var(--text2)] text-sm leading-relaxed border-t border-[var(--border)] pt-4">
                  {faq.answer}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
