'use client'

import { useState } from 'react'

import type { CostAnalysis } from '@/lib/cost'
import { SlotIcon } from '@/lib/icons'
import type { Equipment, EquipSlot } from '@/lib/types'

// =====================================================================
// Props
// =====================================================================

export interface AdjustPanelProps {
  slot: EquipSlot
  currentItem: Equipment
  alternatives: Equipment[]
  targetMapId: string
  userIntent: string
  baselineLoadout: ReadonlyArray<{ slot: EquipSlot; itemId: string }>
  onApply: (newItemId: string, analysis: CostAnalysis) => void
  onCancel: () => void
}

// =====================================================================
// Helpers
// =====================================================================

const SLOT_LABEL: Record<EquipSlot, string> = {
  primary: '主武器',
  secondary: '副武器',
  helmet: '头盔',
  armor: '护甲',
  medical: '医疗',
  utility: '战术',
  backpack: '背包',
}

function verdictMeta(v: CostAnalysis['verdict']): {
  label: string
  sublabel: string
  color: string
  bg: string
  border: string
  glow: string
} {
  switch (v) {
    case 'go':
      return {
        label: 'GO',
        sublabel: '推荐换装',
        color: 'text-[#4ADE80]',
        bg: 'bg-[#4ADE80]/10',
        border: 'border-[#4ADE80]/60',
        glow: 'shadow-[0_0_24px_rgba(74,222,128,0.20)]',
      }
    case 'caution':
      return {
        label: 'CAUTION',
        sublabel: '看情况',
        color: 'text-[#F59E0B]',
        bg: 'bg-[#F59E0B]/10',
        border: 'border-[#F59E0B]/60',
        glow: 'shadow-[0_0_24px_rgba(245,158,11,0.20)]',
      }
    case 'no':
      return {
        label: 'NO',
        sublabel: '不建议',
        color: 'text-[#EF4444]',
        bg: 'bg-[#EF4444]/10',
        border: 'border-[#EF4444]/60',
        glow: 'shadow-[0_0_24px_rgba(239,68,68,0.20)]',
      }
  }
}

function tierColor(tier: number): string {
  switch (tier) {
    case 4: return '#A855F7'
    case 3: return '#4A8BD9'
    case 2: return '#4ADE80'
    default: return '#94A3B8'
  }
}

function summaryStat(eq: Equipment): string {
  const parts: string[] = []
  if (eq.stats.firepower !== undefined) parts.push(`火力 ${eq.stats.firepower}`)
  if (eq.stats.protection !== undefined) parts.push(`防护 ${eq.stats.protection}`)
  if (eq.stats.range) parts.push(eq.stats.range)
  if (eq.stats.nightVision) parts.push('夜视')
  if (eq.stats.medicalEffect) parts.push(eq.stats.medicalEffect)
  parts.push(`${eq.stats.weight}kg`)
  return parts.join(' · ')
}

function formatDelta(n: number): string {
  if (n > 0) return `+${n}`
  return `${n}`
}

function deltaColor(n: number): string {
  if (n > 0) return 'text-[#4ADE80]'
  if (n < 0) return 'text-[#EF4444]'
  return 'text-[var(--text-muted)]'
}

function deltaArrow(n: number): string {
  if (n > 0) return '▲'
  if (n < 0) return '▼'
  return '─'
}

// =====================================================================
// Component
// =====================================================================

export function AdjustPanel(props: AdjustPanelProps) {
  const { slot, currentItem, alternatives, targetMapId, userIntent, baselineLoadout, onApply, onCancel } = props

  const [candidate, setCandidate] = useState<Equipment | null>(null)
  const [analysis, setAnalysis] = useState<CostAnalysis | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function pickCandidate(eq: Equipment): Promise<void> {
    setCandidate(eq)
    setLoading(true)
    setError('')
    setAnalysis(null)
    try {
      const res = await fetch('/api/cost', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetMapId,
          userIntent,
          baselineLoadout,
          swap: {
            slot,
            fromItemId: currentItem.id,
            toItemId: eq.id,
          },
        }),
      })
      const data = (await res.json()) as CostAnalysis | { error: string }
      if (!res.ok || 'error' in data) {
        setError('error' in data ? data.error : 'Cost analysis failed')
      } else {
        setAnalysis(data)
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Network error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div data-demo-zone="adjust" className="px-4 py-3.5 relative">
      {/* Diagonal stripe accent in background */}
      <div className="absolute inset-0 stripe-empty opacity-40 pointer-events-none" />

      {/* Header */}
      <div className="relative flex items-center justify-between mb-3">
        <div className="flex items-baseline gap-2.5">
          <span className="text-[11px] tracking-[0.22em] text-[var(--gold)]">
            ▶ 调整 · ADJUST
          </span>
          <span className="text-[10px] tracking-[0.18em] text-[var(--text-muted)]">
            {SLOT_LABEL[slot]}
          </span>
        </div>
        <button
          data-demo-target="adjust-close"
          onClick={onCancel}
          className="w-6 h-6 flex items-center justify-center text-[var(--text-muted)] hover:text-white hover:bg-white/5 transition-colors"
          aria-label="关闭"
        >
          ✕
        </button>
      </div>

      {/* Current vs Candidate display */}
      <div className="relative grid grid-cols-[1fr_auto_1fr] gap-2 items-stretch mb-3">
        <EquipmentSummary label="当前" eq={currentItem} variant="current" />
        <div className="flex items-center justify-center">
          <div className="text-[var(--gold)] text-lg">→</div>
        </div>
        {candidate ? (
          <EquipmentSummary label="替换为" eq={candidate} variant="candidate" />
        ) : (
          <div className="border border-dashed border-[var(--border-soft)] flex flex-col items-center justify-center text-center px-3 py-2 text-[10px] text-[var(--text-muted)] tracking-wider min-h-[64px]">
            ── 待选择 ──
          </div>
        )}
      </div>

      {/* Body */}
      {/* (A) Picker — when no analysis yet, not loading */}
      {analysis === null && !loading ? (
        <div className="relative">
          <div className="text-[9px] tracking-[0.22em] text-[var(--text-muted)] mb-2">
            可选替换 · ALTERNATIVES
          </div>
          {alternatives.length === 0 ? (
            <div className="border border-dashed border-[var(--border-soft)] p-3 text-[11px] text-[var(--text-muted)] tracking-wider text-center">
              仓库中没有其它 {SLOT_LABEL[slot]} 类装备
            </div>
          ) : (
            <ul className="space-y-1">
              {alternatives.map((eq) => (
                <li key={eq.id}>
                  <button
                    data-demo-target={`alt-${eq.id}`}
                    onClick={() => pickCandidate(eq)}
                    className={`w-full text-left p-2 flex items-center gap-2.5 border transition-all ${
                      candidate?.id === eq.id
                        ? 'border-[var(--gold)] bg-[var(--gold-dim)]/20'
                        : 'border-[var(--border-soft)] bg-[#0A0E16] hover:border-[var(--border-strong)] hover:bg-[#131A26]'
                    }`}
                  >
                    <div className="w-[3px] self-stretch" style={{ background: tierColor(eq.tier) }} />
                    <div
                      className="w-8 h-8 flex items-center justify-center flex-shrink-0 border"
                      style={{
                        borderColor: `${tierColor(eq.tier)}55`,
                        background: `radial-gradient(circle at 30% 30%, ${tierColor(eq.tier)}26 0%, #0A0E16 70%)`,
                        color: tierColor(eq.tier),
                      }}
                    >
                      <SlotIcon slot={eq.type} size={20} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-[12px] text-white truncate">{eq.name}</div>
                      <div className="text-[10px] text-[var(--text-muted)] truncate tabular-nums tnum">
                        {summaryStat(eq)}
                      </div>
                    </div>
                    <div className="text-[9px] font-mono" style={{ color: tierColor(eq.tier) }}>
                      T{eq.tier}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}

      {/* (B) Loading */}
      {loading ? (
        <div className="relative py-6 text-center">
          <div className="text-[11px] tracking-[0.22em] text-[var(--advisor)] inline-flex items-center gap-2">
            <span className="inline-block w-2 h-2 bg-[var(--advisor)] animate-pulse" />
            副官评估中
          </div>
          {candidate ? (
            <div className="text-[10px] text-[var(--text-muted)] mt-1.5">{candidate.name}</div>
          ) : null}
        </div>
      ) : null}

      {/* (C) Error */}
      {error ? (
        <div className="relative border border-[var(--danger)] bg-[var(--danger-dim)] p-2.5 text-[11px] text-[#FCA5A5]">
          <div className="text-[9px] tracking-[0.22em] text-[var(--danger)] mb-1">错误 · ERROR</div>
          <pre className="whitespace-pre-wrap font-mono leading-snug text-[10.5px]">{error}</pre>
        </div>
      ) : null}

      {/* (D) Analysis result */}
      {analysis !== null && candidate !== null ? (
        <div className="relative space-y-3">
          {/* Verdict banner */}
          <div className={`px-3 py-2.5 border ${verdictMeta(analysis.verdict).border} ${verdictMeta(analysis.verdict).bg} ${verdictMeta(analysis.verdict).glow} flex items-center justify-between`}
            data-demo-marker="cost-verdict"
          >
            <div className="flex items-baseline gap-2.5">
              <span className={`text-[16px] font-bold tracking-[0.22em] ${verdictMeta(analysis.verdict).color}`}>
                {verdictMeta(analysis.verdict).label}
              </span>
              <span className={`text-[11px] tracking-[0.18em] ${verdictMeta(analysis.verdict).color} opacity-80`}>
                · {verdictMeta(analysis.verdict).sublabel}
              </span>
            </div>
            <span className="text-[10px] text-[var(--text-muted)] tabular-nums tnum">
              {currentItem.name} → {candidate.name}
            </span>
          </div>

          {/* Delta grid */}
          <div>
            <div className="text-[9px] tracking-[0.22em] text-[var(--text-muted)] mb-1.5">
              属性变化 · DELTA
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              <DeltaCell label="火力" value={analysis.delta.firepower} color="#FB923C" />
              <DeltaCell label="防护" value={analysis.delta.protection} color="#4A8BD9" />
              <DeltaCell label="机动" value={analysis.delta.mobility} color="#4ADE80" />
              <DeltaCell label="医疗" value={analysis.delta.medicalCoverage} color="#A855F7" />
            </div>
          </div>

          {/* Reasoning */}
          <div className="border-l-2 border-[var(--advisor)] pl-3 py-1">
            <div className="text-[9px] tracking-[0.22em] text-[var(--advisor)] mb-1">
              副官判断 · REASONING
            </div>
            <p className="text-[11.5px] leading-relaxed text-[var(--text-dim)] italic">
              &ldquo;{analysis.reasoning}&rdquo;
            </p>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2 pt-1">
            <button
              onClick={() => {
                setCandidate(null)
                setAnalysis(null)
              }}
              className="btn-ghost px-3.5 h-8 text-[11px] tracking-[0.18em]"
            >
              尝试其它
            </button>
            <button
              onClick={() => onApply(candidate.id, analysis)}
              className="btn-primary px-4 h-8 text-[11px] tracking-[0.20em]"
            >
              应用换装 ✓
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}

// =====================================================================
// Sub-components
// =====================================================================

function EquipmentSummary({
  label, eq, variant,
}: { label: string; eq: Equipment; variant: 'current' | 'candidate' }) {
  const rarity = tierColor(eq.tier)
  return (
    <div
      className={`border p-2 relative flex items-center gap-2 ${
        variant === 'current'
          ? 'border-[var(--border-soft)] bg-[#0A0E16]'
          : 'border-[var(--gold-dim)] bg-[#1E2738]/40'
      }`}
    >
      <div className="absolute top-0 left-0 w-[3px] h-full" style={{ background: rarity, opacity: 0.8 }} />
      <div
        className="w-9 h-9 flex items-center justify-center flex-shrink-0 border ml-1"
        style={{
          borderColor: `${rarity}55`,
          background: `radial-gradient(circle at 30% 30%, ${rarity}26 0%, #0A0E16 70%)`,
          color: rarity,
        }}
      >
        <SlotIcon slot={eq.type} size={22} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[9px] tracking-[0.22em] text-[var(--text-muted)]">{label}</div>
        <div className="text-[11.5px] text-white truncate" title={eq.name}>{eq.name}</div>
        <div className="text-[9.5px] text-[var(--text-dim)] truncate tabular-nums tnum">
          {summaryStat(eq)}
        </div>
      </div>
    </div>
  )
}

function DeltaCell({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="border border-[var(--border-soft)] bg-[#0A0E16] px-2 py-1.5 text-center relative overflow-hidden">
      <div className="text-[9px] tracking-[0.20em] text-[var(--text-muted)]">{label}</div>
      <div className={`text-[14px] font-medium mt-0.5 tabular-nums tnum ${deltaColor(value)}`}>
        <span className="text-[10px] mr-0.5">{deltaArrow(value)}</span>
        {formatDelta(value)}
      </div>
      {value !== 0 ? (
        <div
          className="absolute bottom-0 left-0 right-0 h-[2px]"
          style={{ background: color, opacity: 0.5 }}
        />
      ) : null}
    </div>
  )
}
