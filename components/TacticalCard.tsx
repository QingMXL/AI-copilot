'use client'

import { useEffect, useState, type ReactNode } from 'react'

import { AdjustPanel } from './AdjustPanel'
import type { CostAnalysis } from '@/lib/cost'
import { SlotIcon } from '@/lib/icons'
import type {
  Alternative,
  Equipment,
  EquipSlot,
  Gap,
  LoadoutRecommendation,
  Risk,
  RiskSeverity,
  SurvivalEstimate,
} from '@/lib/types'

// =====================================================================
// Constants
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

const SEVERITY_RANK: Record<RiskSeverity, number> = { low: 1, medium: 2, high: 3 }

const SURVIVAL_PCT: Record<SurvivalEstimate, number> = {
  low: 25,
  medium: 50,
  high: 70,
  very_high: 90,
}

// =====================================================================
// Helpers
// =====================================================================

function severityMeta(sev: RiskSeverity): { label: string; color: string; bg: string; border: string } {
  switch (sev) {
    case 'low':
      return { label: '低', color: 'text-[#4ADE80]', bg: 'bg-[#4ADE80]/12', border: 'border-[#4ADE80]/40' }
    case 'medium':
      return { label: '中', color: 'text-[#F59E0B]', bg: 'bg-[#F59E0B]/12', border: 'border-[#F59E0B]/40' }
    case 'high':
      return { label: '高', color: 'text-[#EF4444]', bg: 'bg-[#EF4444]/12', border: 'border-[#EF4444]/40' }
  }
}

function topRiskSeverity(risks: ReadonlyArray<Risk>): RiskSeverity {
  return risks.reduce<RiskSeverity>(
    (acc, r) => (SEVERITY_RANK[r.severity] > SEVERITY_RANK[acc] ? r.severity : acc),
    'low',
  )
}

function survivalMeta(s: SurvivalEstimate): { label: string; pct: number; color: string } {
  switch (s) {
    case 'low':       return { label: '低', pct: 25, color: '#EF4444' }
    case 'medium':    return { label: '中', pct: 50, color: '#F59E0B' }
    case 'high':      return { label: '高', pct: 70, color: '#4ADE80' }
    case 'very_high': return { label: '极高', pct: 90, color: '#4ADE80' }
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

function keyStat(eq: Equipment | undefined): string {
  if (!eq) return '—'
  const s = eq.stats
  if (s.firepower !== undefined) return `火力 ${s.firepower}`
  if (s.protection !== undefined) return `防护 ${s.protection}`
  if (s.nightVision) return '夜视'
  if (s.medicalEffect) return s.medicalEffect
  return `${s.weight}kg`
}

// =====================================================================
// Equipment slot card (clickable for adjust)
// =====================================================================

interface SlotCardProps {
  slot: EquipSlot
  equipment: Equipment | undefined
  itemId: string
  isAdjusting: boolean
  onClick: () => void
}

function SlotCard({ slot, equipment, itemId, isAdjusting, onClick }: SlotCardProps) {
  if (!equipment) {
    return (
      <button
        data-demo-target={`chip-${slot}`}
        onClick={onClick}
        className="border border-[#EF4444]/40 bg-[#EF4444]/8 text-left w-full relative group p-2.5 flex items-center gap-2.5"
      >
        <div className="w-10 h-10 flex items-center justify-center text-[#FCA5A5]">
          <SlotIcon slot={slot} size={28} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-[9px] tracking-[0.22em] text-[#EF4444]/80">{SLOT_LABEL[slot]}</div>
          <div className="text-[12px] text-[#FCA5A5] truncate mt-0.5" title={itemId}>? 未识别</div>
        </div>
      </button>
    )
  }
  const rarity = tierColor(equipment.tier)
  return (
    <button
      data-demo-target={`chip-${slot}`}
      onClick={onClick}
      className={`text-left w-full border transition-all relative group overflow-hidden p-2.5 flex items-center gap-2.5 ${
        isAdjusting
          ? 'border-[var(--gold)] bg-gradient-to-br from-[#1E2738] to-[#131A26] shadow-[inset_0_0_0_1px_rgba(212,160,76,0.25)]'
          : 'border-[var(--border-soft)] bg-[#0E1320] hover:border-[var(--border-strong)] hover:bg-[#131A26]'
      }`}
      style={{
        backgroundImage: isAdjusting
          ? undefined
          : `linear-gradient(135deg, ${rarity}1A 0%, transparent 50%)`,
      }}
    >
      {/* Rarity left strip */}
      <div
        className="absolute top-0 left-0 w-[3px] h-full"
        style={{ background: rarity, opacity: isAdjusting ? 0.6 : 0.85 }}
      />

      {/* Icon square */}
      <div
        className="w-11 h-11 flex items-center justify-center flex-shrink-0 border"
        style={{
          borderColor: `${rarity}55`,
          background: `radial-gradient(circle at 30% 30%, ${rarity}26 0%, #0A0E16 70%)`,
          color: rarity,
        }}
      >
        <SlotIcon slot={slot} size={28} />
      </div>

      {/* Name + key stat */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-1">
          <span className="text-[9px] tracking-[0.22em] text-[var(--text-muted)]">{SLOT_LABEL[slot]}</span>
          <span className="text-[9px] font-mono" style={{ color: rarity }}>T{equipment.tier}</span>
        </div>
        <div className="text-[12.5px] text-white truncate" title={equipment.name}>{equipment.name}</div>
        <div className="text-[10px] text-[var(--text-dim)] tabular-nums tnum">{keyStat(equipment)}</div>
      </div>

      {/* Hover hint */}
      <span className="absolute top-1.5 right-1.5 text-[10px] text-[var(--text-muted)] opacity-0 group-hover:opacity-70 transition-opacity">
        ↻
      </span>
    </button>
  )
}

// =====================================================================
// Attribute bar with delta
// =====================================================================

function AttributeBar({
  label, value, tone,
}: { label: string; value: number; tone: 'firepower' | 'protection' | 'mobility' | 'medical' }) {
  const color =
    tone === 'firepower'  ? '#FB923C' :
    tone === 'protection' ? '#4A8BD9' :
    tone === 'mobility'   ? '#4ADE80' :
                            '#A855F7'
  const pct = Math.max(0, Math.min(100, value))
  return (
    <div className="grid grid-cols-[80px_1fr_44px] gap-2 items-center">
      <span className="text-[10px] tracking-[0.18em] text-[var(--text-dim)]">{label}</span>
      <div className="h-2 bg-[#0A0E16] border border-[var(--border-faint)] relative overflow-hidden">
        <div
          className="absolute inset-y-0 left-0 transition-[width] duration-300"
          style={{
            width: `${pct}%`,
            background: `linear-gradient(90deg, ${color} 0%, ${color}aa 100%)`,
            boxShadow: `0 0 8px ${color}55`,
          }}
        />
        {/* Tick marks at 25/50/75 */}
        {[25, 50, 75].map((t) => (
          <div
            key={t}
            className="absolute top-0 bottom-0 w-px bg-[var(--border-soft)]"
            style={{ left: `${t}%` }}
          />
        ))}
      </div>
      <span className="text-[12px] tabular-nums tnum text-right text-white">{value}</span>
    </div>
  )
}

// =====================================================================
// Collapsible
// =====================================================================

interface CollapsibleProps {
  title: ReactNode
  count: number
  tone?: 'default' | 'warn' | 'danger'
  defaultOpen?: boolean
  children: ReactNode
}

function Collapsible({ title, count, tone = 'default', defaultOpen = true, children }: CollapsibleProps) {
  const [open, setOpen] = useState(defaultOpen)
  const toneColor =
    tone === 'warn'   ? 'text-[var(--warn)]' :
    tone === 'danger' ? 'text-[var(--danger)]' :
                        'text-[var(--text-dim)]'
  return (
    <div className="border-b border-[var(--border-faint)] last:border-b-0">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex justify-between items-center py-2.5 hover:bg-white/[0.02] transition-colors"
      >
        <div className="flex items-baseline gap-2">
          <span className={`text-[11px] tracking-[0.15em] font-medium ${toneColor}`}>
            {title}
          </span>
          <span className="text-[10px] text-[var(--text-muted)] tabular-nums tnum">· {count}</span>
        </div>
        <span className="text-[10px] text-[var(--text-muted)]">{open ? '−' : '+'}</span>
      </button>
      {open ? <div className="pb-3 pt-1">{children}</div> : null}
    </div>
  )
}

// =====================================================================
// Main
// =====================================================================

export interface TacticalCardProps {
  recommendation: LoadoutRecommendation
  equipmentById: Map<string, Equipment>
  ownedEquipment: Equipment[]
  targetMapId: string | null
  userIntent: string
  loading?: boolean
  onAdopt?: () => void
  onReroll?: () => void
  onApplySwap: (index: number, newItemId: string, analysis: CostAnalysis) => void
  hideFooterActions?: boolean
}

export function TacticalCard({
  recommendation,
  equipmentById,
  ownedEquipment,
  targetMapId,
  userIntent,
  loading = false,
  onAdopt,
  onReroll,
  onApplySwap,
  hideFooterActions = false,
}: TacticalCardProps) {
  const r = recommendation
  const hardest = topRiskSeverity(r.risks)
  const sev = severityMeta(hardest)
  const surv = survivalMeta(r.estimated.survivalEstimate)

  const [adjustingIndex, setAdjustingIndex] = useState<number | null>(null)

  useEffect(() => {
    setAdjustingIndex(null)
  }, [recommendation])

  const adjustingItem =
    adjustingIndex !== null ? r.loadout[adjustingIndex] : undefined
  const adjustingEquipment =
    adjustingItem !== undefined ? equipmentById.get(adjustingItem.itemId) : undefined
  const alternatives = adjustingItem
    ? ownedEquipment.filter(
        (e) => e.type === adjustingItem.slot && e.id !== adjustingItem.itemId,
      )
    : []

  return (
    <div
      data-demo-zone="card"
      data-demo-marker="recommendation-loaded"
      className="panel accent-left-blue h-full flex flex-col min-h-0"
    >
      {/* (1) Top status bar — risk + survival + value */}
      <div className="flex items-stretch border-b border-[var(--border-soft)]">
        <StatusCell label="风险等级" value={`${sev.label}风险`} color={sev.color} barColor={hardest === 'high' ? '#EF4444' : hardest === 'medium' ? '#F59E0B' : '#4ADE80'} />
        <StatusCell label="生存预估" value={`${surv.label} ~${surv.pct}%`} color={surv.pct >= 70 ? 'text-[#4ADE80]' : surv.pct >= 50 ? 'text-[#F59E0B]' : 'text-[#EF4444]'} barColor={surv.color} />
        <StatusCell label="配装总价" value={`${r.estimated.totalValue.toLocaleString()} cr`} color="text-[var(--gold)]" barColor="#D4A04C" />
      </div>

      {/* Scroll area for the rest */}
      <div className="flex-1 min-h-0 overflow-y-auto">
        {/* (2) Loadout grid */}
        <div className="px-4 py-3.5 border-b border-[var(--border-faint)]">
          <div className="flex items-center justify-between mb-2.5">
            <div className="text-[10px] tracking-[0.22em] text-[var(--text-muted)]">
              推荐装备 · LOADOUT
            </div>
            <div className="text-[10px] text-[var(--text-muted)]">
              点击任意槽位调整
            </div>
          </div>
          <div className="grid grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-1.5">
            {r.loadout.map((item, i) => (
              <SlotCard
                key={`${item.slot}-${item.itemId}-${i}`}
                slot={item.slot}
                equipment={equipmentById.get(item.itemId)}
                itemId={item.itemId}
                isAdjusting={adjustingIndex === i}
                onClick={() => setAdjustingIndex(adjustingIndex === i ? null : i)}
              />
            ))}
          </div>
        </div>

        {/* (3) Adjust panel — inline below loadout when active */}
        {adjustingIndex !== null && adjustingItem !== undefined && adjustingEquipment !== undefined && targetMapId !== null ? (
          <div className="border-b border-[var(--border-soft)] bg-[#0E1320]/60">
            <AdjustPanel
              slot={adjustingItem.slot}
              currentItem={adjustingEquipment}
              alternatives={alternatives}
              targetMapId={targetMapId}
              userIntent={userIntent}
              baselineLoadout={r.loadout.map((l) => ({ slot: l.slot, itemId: l.itemId }))}
              onApply={(newItemId, analysis) => {
                onApplySwap(adjustingIndex, newItemId, analysis)
                setAdjustingIndex(null)
              }}
              onCancel={() => setAdjustingIndex(null)}
            />
          </div>
        ) : null}

        {/* (4) Attribute bars */}
        <div className="px-4 py-3.5 border-b border-[var(--border-faint)]">
          <div className="text-[10px] tracking-[0.22em] text-[var(--text-muted)] mb-2.5">
            属性评估 · ATTRIBUTES
          </div>
          <div className="space-y-1.5">
            <AttributeBar label="火力" value={r.estimated.firepower} tone="firepower" />
            <AttributeBar label="防护" value={r.estimated.protection} tone="protection" />
            <AttributeBar label="机动" value={r.estimated.mobility} tone="mobility" />
            <AttributeBar label="医疗" value={r.estimated.medicalCoverage} tone="medical" />
          </div>
        </div>

        {/* (5) Rationale */}
        <div className="px-4 py-3.5 border-b border-[var(--border-faint)] relative">
          <div className="absolute left-0 top-3.5 bottom-3.5 w-[2px] bg-[var(--advisor)] opacity-60" />
          <div className="text-[10px] tracking-[0.22em] text-[var(--advisor)] mb-1.5">
            副官分析 · AI RATIONALE
          </div>
          <p className="text-[12.5px] leading-relaxed text-[var(--text)]">
            <span className="text-[var(--advisor)]">&ldquo;</span>
            {r.rationale}
            <span className="text-[var(--advisor)]">&rdquo;</span>
          </p>
        </div>

        {/* (6) Collapsibles */}
        <div className="px-4">
          <Collapsible title="⚠ 风险点 · RISKS" count={r.risks.length} tone={hardest === 'high' ? 'danger' : hardest === 'medium' ? 'warn' : 'default'}>
            <ul className="space-y-2">
              {r.risks.map((risk, i) => (
                <RiskRow key={i} risk={risk} />
              ))}
            </ul>
          </Collapsible>

          {r.gaps.length > 0 ? (
            <Collapsible title="⌧ 装备缺口 · GAPS" count={r.gaps.length} tone="warn">
              <ul className="space-y-2">
                {r.gaps.map((gap, i) => (
                  <GapRow key={i} gap={gap} />
                ))}
              </ul>
            </Collapsible>
          ) : null}

          {r.alternatives.length > 0 ? (
            <Collapsible title="⤴ 备选方案 · ALTERNATIVES" count={r.alternatives.length}>
              <ul className="space-y-2.5">
                {r.alternatives.map((alt, i) => (
                  <AlternativeRow key={i} alt={alt} equipmentById={equipmentById} />
                ))}
              </ul>
            </Collapsible>
          ) : null}
        </div>
      </div>

      {/* (7) Inline footer actions (only when not externalized) */}
      {!hideFooterActions ? (
        <div className="px-4 py-3 flex gap-2 justify-end border-t border-[var(--border-soft)]">
          <button
            onClick={onReroll}
            disabled={loading}
            className="btn-ghost px-4 h-9 text-[12px] tracking-[0.18em]"
          >
            ↻ 重新推理
          </button>
          <button
            data-demo-target="adopt"
            onClick={onAdopt}
            className="btn-primary px-5 h-9 text-[12px] tracking-[0.20em]"
          >
            接受方案 →
          </button>
        </div>
      ) : null}
    </div>
  )
}

// =====================================================================
// Status cell at top of card
// =====================================================================

function StatusCell({
  label, value, color, barColor,
}: { label: string; value: string; color: string; barColor: string }) {
  return (
    <div className="flex-1 px-3.5 py-2.5 border-r border-[var(--border-faint)] last:border-r-0 relative">
      <div className="text-[9px] tracking-[0.22em] text-[var(--text-muted)]">{label}</div>
      <div className={`text-[14px] font-medium mt-1 tabular-nums tnum ${color}`}>
        {value}
      </div>
      <div
        className="absolute bottom-0 left-0 h-[2px]"
        style={{ width: '38%', background: barColor, opacity: 0.7, boxShadow: `0 0 6px ${barColor}55` }}
      />
    </div>
  )
}

// =====================================================================
// Sub-rows
// =====================================================================

function RiskRow({ risk }: { risk: Risk }) {
  const sev = severityMeta(risk.severity)
  return (
    <li className="flex items-start gap-2.5">
      <span className={`flex-shrink-0 px-1.5 py-0.5 text-[9px] tracking-[0.22em] border ${sev.border} ${sev.bg} ${sev.color}`}>
        {risk.type.toUpperCase()}
      </span>
      <span className="text-[11.5px] leading-relaxed text-[var(--text-dim)]">{risk.description}</span>
    </li>
  )
}

function GapRow({ gap }: { gap: Gap }) {
  return (
    <li className="border-l-2 border-[var(--warn)] pl-2.5 text-[11.5px]">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[var(--warn)]">缺 · {gap.missing}</span>
        {gap.costEstimate !== null ? (
          <span className="text-[10px] text-[var(--text-muted)] tabular-nums tnum">
            ~{gap.costEstimate.toLocaleString()} cr
          </span>
        ) : null}
      </div>
      <div className="text-[var(--text-dim)] mt-0.5 leading-relaxed">→ {gap.suggestion}</div>
    </li>
  )
}

function AlternativeRow({
  alt,
  equipmentById,
}: {
  alt: Alternative
  equipmentById: Map<string, Equipment>
}) {
  const items = alt.loadout
    .map((i) => equipmentById.get(i.itemId))
    .filter((n): n is Equipment => Boolean(n))

  return (
    <li className="border border-[var(--border-soft)] bg-[#0E1320] p-2.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[12.5px] text-white font-medium">{alt.label}</span>
      </div>
      <div className="text-[10.5px] text-[var(--text-dim)] mt-1 leading-relaxed">
        权衡: {alt.tradeoff}
      </div>
      <div className="flex flex-wrap gap-1 mt-2">
        {items.slice(0, 6).map((eq) => (
          <span
            key={eq.id}
            className="px-1.5 py-0.5 text-[10px] border-l-2 bg-[#0A0E16]"
            style={{ borderLeftColor: tierColor(eq.tier), color: 'var(--text-dim)' }}
          >
            {eq.name}
          </span>
        ))}
        {alt.loadout.length > 6 ? (
          <span className="px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]">+{alt.loadout.length - 6}</span>
        ) : null}
      </div>
    </li>
  )
}
