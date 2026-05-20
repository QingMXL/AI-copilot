'use client'

import { useEffect } from 'react'

import type { LoadoutRecommendation, MapDef, SurvivalEstimate } from '@/lib/types'

// =====================================================================
// Props
// =====================================================================

export interface MissionConfirmationProps {
  recommendation: LoadoutRecommendation
  selectedMap: MapDef
  playerCredits: number
  onCancel: () => void
  onDeploy: () => void
}

// =====================================================================
// Helpers
// =====================================================================

const SURVIVAL_PCT: Record<SurvivalEstimate, number> = {
  low: 25,
  medium: 50,
  high: 70,
  very_high: 90,
}

function survivalMeta(s: SurvivalEstimate): { label: string; color: string; ring: string } {
  switch (s) {
    case 'low':       return { label: '低',   color: '#EF4444', ring: 'shadow-[0_0_24px_rgba(239,68,68,0.30)]' }
    case 'medium':    return { label: '中',   color: '#F59E0B', ring: 'shadow-[0_0_24px_rgba(245,158,11,0.30)]' }
    case 'high':      return { label: '高',   color: '#4ADE80', ring: 'shadow-[0_0_24px_rgba(74,222,128,0.30)]' }
    case 'very_high': return { label: '极高', color: '#4ADE80', ring: 'shadow-[0_0_30px_rgba(74,222,128,0.40)]' }
  }
}

function difficultyLabel(d: MapDef['difficulty']): string {
  switch (d) {
    case 'low': return '低风险'
    case 'medium': return '中风险'
    case 'high': return '高风险'
    case 'extreme': return '极高风险'
  }
}

function difficultyColor(d: MapDef['difficulty']): string {
  switch (d) {
    case 'low': return '#4ADE80'
    case 'medium': return '#F59E0B'
    case 'high': return '#FB923C'
    case 'extreme': return '#EF4444'
  }
}

// =====================================================================
// Component
// =====================================================================

export function MissionConfirmation(props: MissionConfirmationProps) {
  const { recommendation, selectedMap, playerCredits, onCancel, onDeploy } = props

  useEffect(() => {
    function onKey(e: KeyboardEvent): void {
      if (e.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCancel])

  const totalValue = recommendation.estimated.totalValue
  const creditsPct = playerCredits > 0 ? Math.round((totalValue / playerCredits) * 100) : 0
  const overbudget = creditsPct > 70
  const survival = survivalMeta(recommendation.estimated.survivalEstimate)
  const survivalPct = SURVIVAL_PCT[recommendation.estimated.survivalEstimate]
  const dColor = difficultyColor(selectedMap.difficulty)

  return (
    <div
      onClick={onCancel}
      role="dialog"
      aria-modal="true"
      data-demo-marker="modal"
      data-demo-zone="modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md"
      style={{ background: 'rgba(6, 9, 18, 0.78)' }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="panel accent-left w-full max-w-2xl text-sm relative ticks"
        style={{ boxShadow: '0 24px 80px rgba(0, 0, 0, 0.6), 0 0 0 1px rgba(212, 160, 76, 0.08)' }}
      >
        {/* Header */}
        <div className="h-12 flex justify-between items-center border-b border-[var(--border-soft)] px-5 bg-gradient-to-b from-[#161D2C] to-[#0F1422]">
          <div className="flex items-baseline gap-3">
            <span className="text-[14px] font-medium tracking-[0.18em] text-white">出战确认</span>
            <span className="text-[10px] tracking-[0.30em] text-[var(--gold)]">/ MISSION CONFIRMATION</span>
          </div>
          <button
            onClick={onCancel}
            className="w-8 h-8 flex items-center justify-center text-[var(--text-muted)] hover:text-white hover:bg-white/5 transition-colors"
            aria-label="关闭"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="grid grid-cols-[1.1fr_1fr] gap-0 border-b border-[var(--border-soft)]">
          {/* Left — survival hero */}
          <div className="p-5 border-r border-[var(--border-soft)] relative">
            <div className="text-[10px] tracking-[0.22em] text-[var(--text-muted)] mb-3">
              生存预估 · SURVIVAL ESTIMATE
            </div>

            <div className="flex items-center gap-4">
              {/* Donut-ish ring */}
              <div className={`relative w-24 h-24 ${survival.ring}`}>
                <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                  <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="6" />
                  <circle
                    cx="50" cy="50" r="42" fill="none"
                    stroke={survival.color} strokeWidth="6" strokeLinecap="square"
                    strokeDasharray={`${(survivalPct / 100) * 264} 264`}
                    style={{ filter: `drop-shadow(0 0 6px ${survival.color}aa)` }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-[22px] font-bold tabular-nums tnum" style={{ color: survival.color }}>
                    {survivalPct}
                  </span>
                  <span className="text-[10px] tracking-[0.22em] text-[var(--text-muted)]">%</span>
                </div>
              </div>
              <div>
                <div className="text-[18px] font-semibold tracking-[0.10em]" style={{ color: survival.color }}>
                  {survival.label}
                </div>
                <div className="text-[10px] tracking-[0.22em] text-[var(--text-muted)] mt-1">
                  基于装备 · 地图 · 玩家档案
                </div>
              </div>
            </div>

            <div className="mt-5 space-y-2.5">
              <KVRow label="目标" value={selectedMap.name} />
              <KVRow label="难度" value={difficultyLabel(selectedMap.difficulty)} valueColor={dColor} />
              <KVRow label="时段" value={`${selectedMap.timeOfDay === 'day' ? '白昼' : selectedMap.timeOfDay === 'dusk' ? '黄昏' : '夜间'} · 视野 ${selectedMap.visibilityMeters}m`} />
            </div>
          </div>

          {/* Right — value & risk summary */}
          <div className="p-5 space-y-4">
            <div>
              <div className="text-[10px] tracking-[0.22em] text-[var(--text-muted)] mb-2">
                配装价值 · LOADOUT VALUE
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-[22px] font-semibold text-[var(--gold)] tabular-nums tnum">
                  {totalValue.toLocaleString()}
                  <span className="text-[12px] text-[var(--text-muted)] ml-1">cr</span>
                </span>
                <span className={`text-[11px] tabular-nums tnum ${overbudget ? 'text-[var(--warn)]' : 'text-[var(--text-dim)]'}`}>
                  {creditsPct}% 信用点
                </span>
              </div>
              {/* Spend bar */}
              <div className="mt-2 h-1.5 bg-[#0A0E16] border border-[var(--border-faint)] relative overflow-hidden">
                <div
                  className="absolute inset-y-0 left-0"
                  style={{
                    width: `${Math.min(100, creditsPct)}%`,
                    background: overbudget
                      ? 'linear-gradient(90deg, #F59E0B 0%, #EF4444 100%)'
                      : 'linear-gradient(90deg, var(--gold) 0%, #B8862E 100%)',
                    boxShadow: overbudget ? '0 0 10px rgba(239,68,68,0.40)' : '0 0 10px rgba(212,160,76,0.40)',
                  }}
                />
                <div className="absolute top-0 bottom-0 w-px bg-[var(--warn)]" style={{ left: '70%' }} />
              </div>
              {overbudget ? (
                <div className="text-[10px] text-[var(--warn)] mt-1.5 tracking-wider">
                  ⚠ 超过 70% 信用点门槛 — 死亡损失风险高
                </div>
              ) : null}
            </div>

            <div>
              <div className="text-[10px] tracking-[0.22em] text-[var(--text-muted)] mb-2">
                属性评分 · ATTRIBUTES
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                <MiniStat label="火力" value={recommendation.estimated.firepower} color="#FB923C" />
                <MiniStat label="防护" value={recommendation.estimated.protection} color="#4A8BD9" />
                <MiniStat label="机动" value={recommendation.estimated.mobility} color="#4ADE80" />
                <MiniStat label="医疗" value={recommendation.estimated.medicalCoverage} color="#A855F7" />
              </div>
            </div>
          </div>
        </div>

        {/* Risks & gaps */}
        {recommendation.risks.length > 0 || recommendation.gaps.length > 0 ? (
          <div className="grid grid-cols-2 gap-0 border-b border-[var(--border-soft)]">
            {recommendation.risks.length > 0 ? (
              <div className="p-5 border-r border-[var(--border-soft)]">
                <div className="text-[10px] tracking-[0.22em] text-[var(--danger)] mb-2">
                  ⚠ 接受风险 · RISKS ACCEPTED
                </div>
                <ul className="space-y-1.5">
                  {recommendation.risks.map((risk, i) => (
                    <li key={i} className="text-[11px] flex items-start gap-2 text-[var(--text-dim)]">
                      <span className="text-[var(--danger)] mt-0.5">▸</span>
                      <span>{risk.description}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : <div />}

            {recommendation.gaps.length > 0 ? (
              <div className="p-5">
                <div className="text-[10px] tracking-[0.22em] text-[var(--warn)] mb-2">
                  ⌧ 仍有缺口 · STILL MISSING
                </div>
                <ul className="space-y-1.5">
                  {recommendation.gaps.map((gap, i) => (
                    <li key={i} className="text-[11px] flex items-start gap-2">
                      <span className="text-[var(--warn)] mt-0.5">▸</span>
                      <span>
                        <span className="text-[var(--warn)]">{gap.missing}</span>
                        <span className="text-[var(--text-dim)] ml-1">— {gap.suggestion}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : <div />}
          </div>
        ) : null}

        {/* Actions */}
        <div className="flex justify-between items-center px-5 py-3.5 bg-gradient-to-t from-[#0E1320] to-transparent">
          <button
            data-demo-target="modal-cancel"
            onClick={onCancel}
            autoFocus
            className="btn-secondary px-5 h-10 text-[12px] tracking-[0.20em]"
          >
            ← 返回调整
          </button>
          <button
            onClick={onDeploy}
            className={`px-7 h-10 text-[13px] tracking-[0.22em] ${
              overbudget || survivalPct < 50 ? 'btn-danger' : 'btn-primary'
            }`}
          >
            {overbudget || survivalPct < 50 ? '强行出战 ⚠' : '确认出战 →'}
          </button>
        </div>
      </div>
    </div>
  )
}

// =====================================================================
// Sub-bits
// =====================================================================

function KVRow({ label, value, valueColor }: { label: string; value: string; valueColor?: string }) {
  return (
    <div className="grid grid-cols-[64px_1fr] gap-3 items-baseline text-[11.5px]">
      <span className="text-[10px] tracking-[0.22em] text-[var(--text-muted)]">{label}</span>
      <span className="text-[var(--text)]" style={valueColor ? { color: valueColor } : undefined}>
        {value}
      </span>
    </div>
  )
}

function MiniStat({ label, value, color }: { label: string; value: number; color: string }) {
  const pct = Math.max(0, Math.min(100, value))
  return (
    <div className="border border-[var(--border-soft)] bg-[#0A0E16] p-1.5 relative overflow-hidden">
      <div className="text-[9px] tracking-[0.20em] text-[var(--text-muted)]">{label}</div>
      <div className="text-[15px] font-semibold tabular-nums tnum mt-0.5" style={{ color }}>
        {value}
      </div>
      <div className="absolute bottom-0 left-0 h-[2px]" style={{ width: `${pct}%`, background: color, opacity: 0.7 }} />
    </div>
  )
}
