'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { CompanionVisor } from '@/lib/icons'

// =====================================================================
// Types
// =====================================================================

export type CompanionMood = 'idle' | 'thinking' | 'speaking' | 'alert'

export type ChatRole = 'companion' | 'player' | 'system'

export interface ChatMessage {
  id: string
  role: ChatRole
  text: string
  ts: number
}

export interface CompanionProps {
  // Driven by parent: when set, companion is in the matching mood
  mood?: CompanionMood
  // External message stream — parent can push companion lines (e.g. on recommendation arrival)
  pushedMessages?: ChatMessage[]
  // Hints visible above the avatar when collapsed (rotating); empty array = no hint
  ambientHints?: string[]
  // Callback when player types and submits a free-form question
  onPlayerAsk?: (question: string) => Promise<string>
  // Force-open the panel (e.g. parent says "show what you got")
  autoOpen?: boolean
}

// =====================================================================
// Helpers
// =====================================================================

function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

const COMPANION_NAME = '副官-薇'
const COMPANION_SUB = 'OP-VERA · 战术 AI'

// =====================================================================
// Component
// =====================================================================

export function Companion({
  mood = 'idle',
  pushedMessages,
  ambientHints,
  onPlayerAsk,
  autoOpen,
}: CompanionProps) {
  // Internal state — start collapsed so the small companion character is the first thing the player sees
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: uid(),
      role: 'companion',
      text: '副官在线。选一张地图,告诉我打算干嘛,我给你出战备方案。',
      ts: Date.now(),
    },
  ])
  const [input, setInput] = useState('')
  const [asking, setAsking] = useState(false)
  const [hintIndex, setHintIndex] = useState(0)
  const scrollRef = useRef<HTMLDivElement | null>(null)

  // Merge pushed messages: dedupe by id, append in order
  useEffect(() => {
    if (!pushedMessages || pushedMessages.length === 0) return
    setMessages((prev) => {
      const seen = new Set(prev.map((m) => m.id))
      const additions = pushedMessages.filter((m) => !seen.has(m.id))
      if (additions.length === 0) return prev
      return [...prev, ...additions]
    })
  }, [pushedMessages])

  // Auto-open when parent requests
  useEffect(() => {
    if (autoOpen) setOpen(true)
  }, [autoOpen])

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    el.scrollTop = el.scrollHeight
  }, [messages, open])

  // Rotate ambient hints
  useEffect(() => {
    if (!ambientHints || ambientHints.length <= 1) return
    const t = setInterval(() => {
      setHintIndex((i) => (i + 1) % ambientHints.length)
    }, 4500)
    return () => clearInterval(t)
  }, [ambientHints])

  const handleSubmit = useCallback(async (e?: React.FormEvent) => {
    e?.preventDefault()
    const q = input.trim()
    if (!q || asking) return
    setInput('')
    const playerMsg: ChatMessage = { id: uid(), role: 'player', text: q, ts: Date.now() }
    setMessages((m) => [...m, playerMsg])
    setAsking(true)
    try {
      let reply: string
      if (onPlayerAsk) {
        reply = await onPlayerAsk(q)
      } else {
        // Default: hit /api/chat
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: q }),
        })
        const data = (await res.json()) as { text?: string; error?: string }
        reply = data.text ?? data.error ?? '副官没听清,再说一次?'
      }
      const replyMsg: ChatMessage = {
        id: uid(),
        role: 'companion',
        text: reply,
        ts: Date.now(),
      }
      setMessages((m) => [...m, replyMsg])
    } catch (err: unknown) {
      const errMsg: ChatMessage = {
        id: uid(),
        role: 'system',
        text: err instanceof Error ? err.message : '通讯故障',
        ts: Date.now(),
      }
      setMessages((m) => [...m, errMsg])
    } finally {
      setAsking(false)
    }
  }, [input, asking, onPlayerAsk])

  const effectiveMood: CompanionMood = asking ? 'thinking' : mood
  const accent = moodColor(effectiveMood)
  const currentHint = ambientHints && ambientHints.length > 0 ? ambientHints[hintIndex % ambientHints.length] : null

  // Collapsed: chunky avatar + speech bubble — sized for at-a-glance readability
  if (!open) {
    return (
      <div className="fixed bottom-28 right-6 z-40 flex flex-col items-end gap-3 pointer-events-auto">
        {currentHint ? (
          <button
            onClick={() => setOpen(true)}
            className="max-w-[340px] panel-hi px-4 py-3 text-[13px] leading-relaxed text-left hover:border-[var(--advisor)] transition-colors shadow-[0_8px_28px_rgba(0,0,0,0.4)]"
            style={{ borderColor: 'rgba(125, 211, 252, 0.45)' }}
          >
            <div className="flex items-center gap-1.5 mb-1.5">
              <span
                className="inline-block w-1.5 h-1.5 rounded-full"
                style={{ background: accent, boxShadow: `0 0 6px ${accent}` }}
              />
              <span className="text-[10px] tracking-[0.22em] font-medium" style={{ color: accent }}>
                {COMPANION_NAME}
              </span>
            </div>
            <div className="text-[var(--text)]">{currentHint}</div>
            <div className="mt-2 text-[10px] tracking-[0.18em] text-[var(--text-muted)]">
              点击展开对话 →
            </div>
          </button>
        ) : null}

        <button
          onClick={() => setOpen(true)}
          className="relative w-[88px] h-[88px] flex items-center justify-center hover:scale-105 transition-transform"
          aria-label={`打开 ${COMPANION_NAME}`}
        >
          <div
            className="absolute inset-0 rounded-full pulse-glow"
            style={{
              background: `radial-gradient(circle, ${accent}40 0%, transparent 70%)`,
            }}
          />
          <CompanionVisor size={80} state={effectiveMood} />
          {effectiveMood === 'alert' || effectiveMood === 'speaking' ? (
            <span
              className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full"
              style={{
                background: accent,
                boxShadow: `0 0 10px ${accent}`,
              }}
            />
          ) : null}
        </button>
      </div>
    )
  }

  // Expanded: chat panel — sized for comfortable reading on PC
  return (
    <div
      data-companion-zone
      className="fixed bottom-28 right-6 z-40 w-[400px] panel-hi flex flex-col pointer-events-auto"
      style={{
        height: 520,
        borderColor: 'rgba(125, 211, 252, 0.40)',
        boxShadow: '0 24px 64px rgba(0, 0, 0, 0.60), 0 0 0 1px rgba(125, 211, 252, 0.12), 0 0 48px rgba(125, 211, 252, 0.16)',
      }}
    >
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--border-soft)] bg-gradient-to-b from-[#171F2E] to-[#0E1322]">
        <div className="relative w-12 h-12 flex-shrink-0">
          <div
            className="absolute inset-0 rounded-full"
            style={{
              background: `radial-gradient(circle, ${accent}55 0%, transparent 65%)`,
            }}
          />
          <CompanionVisor size={48} state={effectiveMood} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-[15px] font-medium tracking-[0.10em] text-white truncate">
            {COMPANION_NAME}
          </div>
          <div className="flex items-center gap-2 mt-0.5">
            <span
              className="inline-block w-2 h-2 rounded-full"
              style={{
                background: accent,
                boxShadow: `0 0 6px ${accent}`,
              }}
            />
            <span className="text-[10.5px] tracking-[0.20em] text-[var(--text-muted)]">
              {moodLabel(effectiveMood)} · {COMPANION_SUB}
            </span>
          </div>
        </div>
        <button
          onClick={() => setOpen(false)}
          className="w-9 h-9 flex items-center justify-center text-[var(--text-muted)] hover:text-white hover:bg-white/8 transition-colors text-[18px]"
          aria-label="收起到角色"
          title="收起到角色"
        >
          ✕
        </button>
      </div>

      {/* Messages */}
      <div
        ref={scrollRef}
        className="flex-1 min-h-0 overflow-y-auto px-4 py-4 space-y-3.5 text-[13.5px] leading-relaxed"
      >
        {messages.map((m) => (
          <MessageBubble key={m.id} msg={m} />
        ))}
        {asking ? (
          <div className="flex items-center gap-2 pl-1 text-[var(--advisor)]">
            <span className="inline-flex gap-0.5">
              <span className="w-2 h-2 bg-current rounded-full typing-dot" />
              <span className="w-2 h-2 bg-current rounded-full typing-dot" />
              <span className="w-2 h-2 bg-current rounded-full typing-dot" />
            </span>
            <span className="text-[11.5px] tracking-[0.18em]">副官分析中</span>
          </div>
        ) : null}
      </div>

      {/* Input */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 px-3 py-3 border-t border-[var(--border-soft)] bg-[#0A0E16]"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="向副官提问..."
          disabled={asking}
          className="flex-1 bg-transparent border border-[var(--border-soft)] focus:border-[var(--advisor)] px-3 py-2 text-[13px] placeholder:text-[var(--text-muted)] disabled:opacity-40 transition-colors"
        />
        <button
          type="submit"
          disabled={asking || !input.trim()}
          className="btn-secondary h-10 px-4 text-[12.5px] tracking-[0.18em] disabled:opacity-30"
        >
          发送
        </button>
      </form>
    </div>
  )
}

// =====================================================================
// Sub-bits
// =====================================================================

function moodColor(m: CompanionMood): string {
  switch (m) {
    case 'alert':    return '#FB923C'
    case 'thinking': return '#A855F7'
    case 'speaking': return '#7DD3FC'
    case 'idle':     return '#7DD3FC'
  }
}

function moodLabel(m: CompanionMood): string {
  switch (m) {
    case 'alert':    return '警示'
    case 'thinking': return '思考中'
    case 'speaking': return '播报中'
    case 'idle':     return '在线'
  }
}

function MessageBubble({ msg }: { msg: ChatMessage }) {
  if (msg.role === 'system') {
    return (
      <div className="text-center text-[11px] tracking-[0.18em] text-[var(--danger)]">
        ── {msg.text} ──
      </div>
    )
  }
  if (msg.role === 'player') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[300px] px-3 py-2 bg-[var(--gold-dim)]/30 border-l-2 border-[var(--gold)] text-[var(--text)] text-right text-[13px]">
          {msg.text}
        </div>
      </div>
    )
  }
  // companion
  return (
    <div className="flex gap-2.5">
      <div className="w-1 self-stretch bg-[var(--advisor)] opacity-70 flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <div className="text-[10px] tracking-[0.22em] text-[var(--advisor)] mb-1">
          {COMPANION_NAME}
        </div>
        <div className="text-[var(--text)] whitespace-pre-wrap text-[13px] leading-relaxed">{msg.text}</div>
      </div>
    </div>
  )
}

export function makeMessage(text: string, role: ChatRole = 'companion'): ChatMessage {
  return { id: uid(), role, text, ts: Date.now() }
}
