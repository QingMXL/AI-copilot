'use client'

import { useEffect, useMemo, useRef, useState } from 'react'

import { Companion, makeMessage, type ChatMessage, type CompanionMood } from '@/components/Companion'
import { DemoController } from '@/components/DemoController'
import { MissionConfirmation } from '@/components/MissionConfirmation'
import { TacticalCard } from '@/components/TacticalCard'
import type { CostAnalysis } from '@/lib/cost'
import {
  CompanionVisor,
  CreditIcon,
  CrosshairIcon,
  DuskIcon,
  ExtractionIcon,
  EyeIcon,
  FactionEmblem,
  MoonIcon,
  ShieldIcon,
  SkullIcon,
  SlotIcon,
  SunIcon,
  WarningIcon,
} from '@/lib/icons'
import { MapArt, MapThumbnail } from '@/lib/map-art'
import { mockEquipment, mockMaps, mockPlayer } from '@/lib/mock-data'
import type {
  Difficulty,
  Equipment,
  EquipSlot,
  LoadoutRecommendation,
  MapDef,
  RaidOutcome,
  RaidRecord,
  TimeOfDay,
} from '@/lib/types'

// =====================================================================
// Helpers
// =====================================================================

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n))
}

function difficultyLabel(d: Difficulty): string {
  switch (d) {
    case 'low': return '低风险'
    case 'medium': return '中风险'
    case 'high': return '高风险'
    case 'extreme': return '极高风险'
  }
}

function difficultySkulls(d: Difficulty): number {
  switch (d) {
    case 'low': return 1
    case 'medium': return 2
    case 'high': return 3
    case 'extreme': return 4
  }
}

function difficultyColor(d: Difficulty): string {
  switch (d) {
    case 'low': return '#4ADE80'
    case 'medium': return '#F59E0B'
    case 'high': return '#FB923C'
    case 'extreme': return '#EF4444'
  }
}

function timeOfDayMeta(t: TimeOfDay): { label: string; Icon: typeof SunIcon } {
  switch (t) {
    case 'day':   return { label: '白昼', Icon: SunIcon }
    case 'dusk':  return { label: '黄昏', Icon: DuskIcon }
    case 'night': return { label: '夜间', Icon: MoonIcon }
  }
}

function outcomeMeta(o: RaidOutcome): { label: string; color: string } {
  switch (o) {
    case 'extracted': return { label: '撤离', color: '#4ADE80' }
    case 'died':      return { label: '阵亡', color: '#EF4444' }
    case 'aborted':   return { label: '中止', color: '#94A3B8' }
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

function tierLabel(tier: number): string {
  switch (tier) {
    case 4: return '史诗'
    case 3: return '稀有'
    case 2: return '良品'
    default: return '普通'
  }
}

const SLOT_LABEL: Record<EquipSlot, string> = {
  primary: '主武器', secondary: '副武器', helmet: '头盔', armor: '护甲',
  medical: '医疗', utility: '战术', backpack: '背包',
}

const SLOT_ORDER: EquipSlot[] = ['primary', 'secondary', 'helmet', 'armor', 'medical', 'utility', 'backpack']

function survivalEstimateLabel(s: LoadoutRecommendation['estimated']['survivalEstimate']): string {
  switch (s) {
    case 'low':       return '低'
    case 'medium':    return '中'
    case 'high':      return '高'
    case 'very_high': return '极高'
  }
}

// =====================================================================
// Page
// =====================================================================

export default function Home() {
  const [selectedMapId, setSelectedMapId] = useState<string | null>(null)
  const [intent, setIntent] = useState('')
  const [recommendation, setRecommendation] = useState<LoadoutRecommendation | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [confirmingDeploy, setConfirmingDeploy] = useState(false)
  const [deployedNotice, setDeployedNotice] = useState(false)
  const [companionMood, setCompanionMood] = useState<CompanionMood>('idle')
  const [pushedMessages, setPushedMessages] = useState<ChatMessage[]>([])

  // Track which side-effects have already fired so we don't spam companion
  const lastIntelMapIdRef = useRef<string | null>(null)
  const lastRecHashRef = useRef<string>('')

  const selectedMap = useMemo(
    () => mockMaps.find((m) => m.id === selectedMapId) ?? null,
    [selectedMapId],
  )

  const equipmentById = useMemo(() => {
    const map = new Map<string, Equipment>()
    for (const e of mockEquipment) map.set(e.id, e)
    return map
  }, [])

  const ownedEquipment = useMemo(
    () => mockEquipment.filter((e) => e.owned),
    [],
  )

  // ===== Companion side-effects =====

  // When map changes, push a quick intel briefing
  useEffect(() => {
    if (!selectedMap) return
    if (lastIntelMapIdRef.current === selectedMap.id) return
    lastIntelMapIdRef.current = selectedMap.id

    const hardReq = selectedMap.hardRequirements[0]
    const lines = [
      `已锁定目标:${selectedMap.name}。${difficultyLabel(selectedMap.difficulty)},${timeOfDayMeta(selectedMap.timeOfDay).label},能见度 ${selectedMap.visibilityMeters} 米。`,
      hardReq ? `⚠ 硬性要求 — ${hardReq.description}` : null,
      `告诉我你这次想干嘛,我给你出方案。`,
    ].filter((s): s is string => Boolean(s))

    setPushedMessages((prev) => [...prev, makeMessage(lines.join('\n\n'))])
    setCompanionMood('speaking')
    const t = setTimeout(() => setCompanionMood('idle'), 2200)
    return () => clearTimeout(t)
  }, [selectedMap])

  // When recommendation lands, push a concise summary
  useEffect(() => {
    if (!recommendation) return
    const hash = JSON.stringify(recommendation.loadout)
    if (lastRecHashRef.current === hash) return
    lastRecHashRef.current = hash

    const survival = survivalEstimateLabel(recommendation.estimated.survivalEstimate)
    const topRisk = recommendation.risks.find(r => r.severity === 'high') ?? recommendation.risks[0]

    const lines = [
      `方案已生成。火力 ${recommendation.estimated.firepower} · 防护 ${recommendation.estimated.protection} · 总价 ${recommendation.estimated.totalValue.toLocaleString()} cr。`,
      `预估生存 ${survival}。${topRisk ? `首要风险:${topRisk.description}` : '没有显著风险。'}`,
      `不满意就点装备槽手动调整,或者直接接受方案出战。`,
    ]
    setPushedMessages((prev) => [...prev, makeMessage(lines.join('\n\n'))])
    setCompanionMood('alert')
    const t = setTimeout(() => setCompanionMood('idle'), 2400)
    return () => clearTimeout(t)
  }, [recommendation])

  // ===== Actions =====

  async function submit(): Promise<void> {
    if (!selectedMapId || !intent.trim()) return
    setLoading(true)
    setCompanionMood('thinking')
    setError('')
    setRecommendation(null)
    lastRecHashRef.current = ''
    try {
      const res = await fetch('/api/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetMapId: selectedMapId, userIntent: intent }),
      })
      const data = (await res.json()) as LoadoutRecommendation | { error: string }
      if (!res.ok || 'error' in data) {
        const msg = 'error' in data ? data.error : 'Request failed'
        setError(msg)
        setPushedMessages((prev) => [...prev, makeMessage(`通讯故障:${msg}`, 'system')])
        setCompanionMood('alert')
      } else {
        setRecommendation(data)
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Network error'
      setError(msg)
      setPushedMessages((prev) => [...prev, makeMessage(`通讯故障:${msg}`, 'system')])
      setCompanionMood('alert')
    } finally {
      setLoading(false)
    }
  }

  function handleApplySwap(index: number, newItemId: string, analysis: CostAnalysis): void {
    const fromItem = recommendation?.loadout[index]
    const toItem = equipmentById.get(newItemId)
    if (fromItem && toItem) {
      const fromEq = equipmentById.get(fromItem.itemId)
      const verdictText =
        analysis.verdict === 'go' ? '推荐' :
        analysis.verdict === 'caution' ? '可行但需注意' : '不推荐'
      setPushedMessages((prev) => [
        ...prev,
        makeMessage(
          `换装已应用:${fromEq?.name ?? fromItem.itemId} → ${toItem.name}。判定 ${verdictText}。${analysis.reasoning}`,
        ),
      ])
    }

    setRecommendation((prev) => {
      if (!prev) return prev
      const target = prev.loadout[index]
      if (!target) return prev
      const newLoadout = prev.loadout.map((item, i) =>
        i === index ? { ...item, itemId: newItemId } : item,
      )
      return {
        ...prev,
        loadout: newLoadout,
        estimated: {
          ...prev.estimated,
          firepower: clamp(prev.estimated.firepower + analysis.delta.firepower, 0, 100),
          protection: clamp(prev.estimated.protection + analysis.delta.protection, 0, 100),
          mobility: clamp(prev.estimated.mobility + analysis.delta.mobility, 0, 100),
          medicalCoverage: clamp(prev.estimated.medicalCoverage + analysis.delta.medicalCoverage, 0, 100),
        },
      }
    })
  }

  function handleAdoptClick(): void {
    setConfirmingDeploy(true)
    if (recommendation && selectedMap) {
      const over = recommendation.estimated.totalValue / mockPlayer.credits > 0.7
      setPushedMessages((prev) => [
        ...prev,
        makeMessage(
          over
            ? `准备出战 ${selectedMap.name}。提醒一下——这套配装超过你 70% 信用点,死了损失会很重,你确定?`
            : `准备出战 ${selectedMap.name}。配装合理,无超支警告。好运。`,
        ),
      ])
    }
  }

  // ===== Companion ambient hints (rotating, when collapsed) =====
  const ambientHints = useMemo<string[]>(() => {
    const hints: string[] = []
    if (!selectedMap) {
      hints.push('先在左边挑一张地图,我才能给你出方案。')
    } else if (!recommendation && !loading) {
      hints.push(`目标已选 ${selectedMap.name}。在意图栏告诉我你的打算,然后点请求方案。`)
    } else if (recommendation) {
      hints.push('方案已就绪,装备槽支持点击调整。')
      const topRisk = recommendation.risks.find(r => r.severity === 'high')
      if (topRisk) hints.push(`注意:${topRisk.description}`)
    }
    return hints
  }, [selectedMap, recommendation, loading])

  return (
    <main className="h-screen flex flex-col text-[var(--text)] overflow-hidden hex-bg vignette">
      <TopNav />

      <div className="flex-1 grid grid-cols-[320px_minmax(0,1fr)_320px] gap-3 px-4 py-3 min-h-0">
        <BriefingColumn
          selectedMap={selectedMap}
          onSelectMap={setSelectedMapId}
          intent={intent}
          onIntentChange={setIntent}
          onSubmit={submit}
          loading={loading}
          error={error}
          hasRecommendation={recommendation !== null}
        />

        <CenterColumn
          selectedMap={selectedMap}
          recommendation={recommendation}
          loading={loading}
          equipmentById={equipmentById}
          ownedEquipment={ownedEquipment}
          intent={intent}
          onApplySwap={handleApplySwap}
        />

        <ProfileColumn ownedEquipment={ownedEquipment} />
      </div>

      <StatusBar
        selectedMap={selectedMap}
        recommendation={recommendation}
        loading={loading}
        onReroll={submit}
        onAdopt={handleAdoptClick}
      />

      <Companion
        mood={companionMood}
        pushedMessages={pushedMessages}
        ambientHints={ambientHints}
      />

      {confirmingDeploy && recommendation !== null && selectedMap !== null ? (
        <MissionConfirmation
          recommendation={recommendation}
          selectedMap={selectedMap}
          playerCredits={mockPlayer.credits}
          onCancel={() => setConfirmingDeploy(false)}
          onDeploy={() => {
            setConfirmingDeploy(false)
            setRecommendation(null)
            lastRecHashRef.current = ''
            setDeployedNotice(true)
            setPushedMessages((prev) => [...prev, makeMessage('已部署。好运,战术官 ✦', 'companion')])
            setTimeout(() => setDeployedNotice(false), 3000)
          }}
        />
      ) : null}

      {deployedNotice ? (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-40 panel-hi clip-notch-sm px-6 py-3 text-xs tracking-[0.18em] shadow-[0_0_40px_rgba(212,160,76,0.30)]">
          <span className="text-[var(--gold)] mr-2">●</span>
          已部署 · 好运,战术官。
        </div>
      ) : null}

      <DemoController
        setIntent={setIntent}
        resetState={() => {
          setSelectedMapId(null)
          setIntent('')
          setRecommendation(null)
          lastRecHashRef.current = ''
          lastIntelMapIdRef.current = null
          setError('')
          setConfirmingDeploy(false)
          setDeployedNotice(false)
          setPushedMessages([])
          setCompanionMood('idle')
        }}
      />
    </main>
  )
}

// =====================================================================
// Top nav
// =====================================================================

function TopNav() {
  return (
    <header className="h-16 flex-shrink-0 flex items-stretch border-b border-[var(--border-soft)] bg-gradient-to-b from-[#0E1320] via-[#0C111D] to-[#080B15] relative">
      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[var(--gold-dim)] to-transparent" />

      {/* Logo */}
      <div className="px-6 flex flex-col justify-center border-r border-[var(--border-soft)] relative">
        <div className="absolute left-3 top-2 w-1 h-2.5 bg-[var(--gold)] opacity-80" />
        <div className="flex items-baseline gap-2">
          <span className="text-[17px] font-bold tracking-[0.18em] text-[var(--gold)]">LOADOUT</span>
          <span className="text-[17px] font-bold tracking-[0.18em] text-white">COPILOT</span>
        </div>
        <div className="text-[10px] tracking-[0.30em] text-[var(--text-muted)] mt-0.5">
          战术副官 · TACTICAL ADVISOR
        </div>
      </div>

      {/* Tabs */}
      <nav className="flex items-stretch text-[13.5px]">
        <NavTab label="作战准备" active={false} />
        <NavTab label="配装调整" active />
        <NavTab label="仓库背包" active={false} />
        <NavTab label="战斗复盘" active={false} />
        <NavTab label="副官指挥" active={false} />
      </nav>

      <div className="flex-1" />

      {/* Resources */}
      <div className="flex items-stretch text-[13px]">
        <ResourceChip Icon={CreditIcon} label="信用点" value={mockPlayer.credits.toLocaleString()} accent="gold" />
        <ResourceChip Icon={ShieldIcon} label="材料" value="142" accent="blue" />
        <ResourceChip Icon={CrosshairIcon} label="情报" value="7" accent="advisor" />
      </div>

      {/* Player avatar */}
      <div className="px-5 flex items-center gap-3 border-l border-[var(--border-soft)]">
        <div className="text-right">
          <div className="text-[13px] tracking-wider text-white">{mockPlayer.callsign}</div>
          <div className="text-[10px] tracking-[0.20em] text-[var(--text-muted)] mt-0.5 flex items-center justify-end gap-1.5">
            <span style={{ color: 'var(--gold)' }}>LV.{mockPlayer.level}</span>
            <span className="opacity-60">·</span>
            <FactionEmblem faction={mockPlayer.faction} size={13} className="text-[var(--gold-hi)] opacity-80" />
            <span>{mockPlayer.faction.toUpperCase()}</span>
          </div>
        </div>
        <PlayerPortrait size={44} />
      </div>
    </header>
  )
}

function NavTab({ label, active }: { label: string; active: boolean }) {
  return (
    <button
      className={`px-6 relative flex items-center tracking-[0.12em] transition-colors ${
        active ? 'text-white font-medium' : 'text-[var(--text-muted)] hover:text-[var(--text-dim)]'
      }`}
    >
      {label}
      {active ? (
        <span className="absolute bottom-0 left-3 right-3 h-[2.5px] bg-[var(--gold)] shadow-[0_0_10px_rgba(212,160,76,0.6)]" />
      ) : null}
    </button>
  )
}

function ResourceChip({
  Icon, label, value, accent,
}: { Icon: typeof CreditIcon; label: string; value: string; accent: 'gold' | 'blue' | 'advisor' }) {
  const color = accent === 'gold' ? 'text-[var(--gold)]' : accent === 'blue' ? 'text-[var(--blue-hi)]' : 'text-[var(--advisor)]'
  return (
    <div className="px-4 flex items-center gap-2.5 border-l border-[var(--border-soft)]">
      <Icon size={22} className={color} />
      <div>
        <div className={`text-[15px] font-semibold tabular-nums tnum leading-none ${color}`}>{value}</div>
        <div className="text-[10px] tracking-[0.20em] text-[var(--text-muted)] mt-1">{label}</div>
      </div>
    </div>
  )
}

function PlayerPortrait({ size = 38 }: { size?: number }) {
  // Stylized SVG portrait — sci-fi hex frame with abstract face silhouette
  return (
    <div
      className="relative flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 40 40" width={size} height={size}>
        <defs>
          <linearGradient id="hexBg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1E2738" />
            <stop offset="100%" stopColor="#0A0E16" />
          </linearGradient>
        </defs>
        {/* Hex frame */}
        <polygon
          points="20,2 36,11 36,29 20,38 4,29 4,11"
          fill="url(#hexBg)"
          stroke="var(--gold)"
          strokeWidth="1"
        />
        <polygon
          points="20,2 36,11 36,29 20,38 4,29 4,11"
          fill="none"
          stroke="var(--gold-dim)"
          strokeWidth="0.5"
          strokeDasharray="2 1.5"
          opacity="0.6"
        />
        {/* Face silhouette — abstract head + shoulder */}
        <circle cx="20" cy="17" r="5.5" fill="#26344E" stroke="rgba(255,255,255,0.20)" strokeWidth="0.5" />
        <path
          d="M 11 32 C 12 26, 16 24, 20 24 C 24 24, 28 26, 29 32"
          fill="#26344E"
          stroke="rgba(255,255,255,0.20)"
          strokeWidth="0.5"
        />
        {/* Visor */}
        <rect x="15" y="15.5" width="10" height="1.5" fill="var(--gold)" opacity="0.85" />
      </svg>
      {/* Level indicator notch */}
      <div className="absolute -bottom-1 left-1.5 right-1.5 h-[2px] bg-gradient-to-r from-[var(--gold)] via-[var(--gold)] to-transparent"
           style={{ background: `linear-gradient(90deg, var(--gold) 0%, var(--gold) ${(mockPlayer.level / 50) * 100}%, transparent ${(mockPlayer.level / 50) * 100}%)` }}
      />
    </div>
  )
}

// =====================================================================
// LEFT — Briefing column (map selector + intent + send)
// =====================================================================

interface BriefingColumnProps {
  selectedMap: MapDef | null
  onSelectMap: (id: string) => void
  intent: string
  onIntentChange: (v: string) => void
  onSubmit: () => void
  loading: boolean
  error: string
  hasRecommendation: boolean
}

function BriefingColumn(props: BriefingColumnProps) {
  const { selectedMap, onSelectMap, intent, onIntentChange, onSubmit, loading, error, hasRecommendation } = props
  const canSubmit = selectedMap !== null && intent.trim().length > 0 && !loading

  return (
    <section
      data-demo-zone="briefing"
      className="panel accent-left flex flex-col overflow-y-auto min-h-0 hud-corners scanlines"
    >
      <span className="hud-bl" />
      <PanelHeader title="作战简报" subtitle="BRIEFING" />

      <div className="px-3 py-3 border-b border-[var(--border-faint)]">
        <SectionLabel>目标地图 · TARGET</SectionLabel>
        <ul className="mt-2.5 space-y-2">
          {mockMaps.map((m) => (
            <li key={m.id}>
              <MapCard
                map={m}
                active={selectedMap?.id === m.id}
                onClick={() => onSelectMap(m.id)}
              />
            </li>
          ))}
        </ul>
      </div>

      <div className="px-3 py-3 flex-1">
        <SectionLabel>意图陈述 · INTENT</SectionLabel>
        <div className="mt-2.5 space-y-2">
          <textarea
            value={intent}
            onChange={(e) => onIntentChange(e.target.value)}
            placeholder={selectedMap ? "向副官说明这次出战的打算..." : "请先选择目标地图"}
            rows={4}
            disabled={selectedMap === null || loading}
            className="w-full bg-[#0A0E16] border border-[var(--border-soft)] focus:border-[var(--gold-dim)] p-3 text-[12px] leading-relaxed placeholder:text-[var(--text-muted)] disabled:opacity-40 disabled:cursor-not-allowed resize-none transition-colors"
          />
          <button
            data-demo-target="send"
            onClick={onSubmit}
            disabled={!canSubmit}
            className={`w-full h-10 text-[12px] tracking-[0.20em] ${
              hasRecommendation ? 'btn-secondary' : 'btn-primary'
            } disabled:cursor-not-allowed flex items-center justify-center gap-2`}
          >
            {loading ? (
              <>
                <span className="inline-block w-2 h-2 bg-current animate-pulse" />
                <span>AI 推理中</span>
              </>
            ) : hasRecommendation ? (
              <>
                <span>↻ 重新推理</span>
              </>
            ) : (
              <>
                <CrosshairIcon size={16} />
                <span>请求方案</span>
              </>
            )}
          </button>
        </div>

        {error ? (
          <div className="mt-3 border border-[var(--danger)] bg-[var(--danger-dim)] p-2.5 text-[11px] text-[#FCA5A5]">
            <div className="text-[9px] tracking-[0.22em] text-[var(--danger)] mb-1 flex items-center gap-1.5">
              <WarningIcon size={12} />
              错误 · ERROR
            </div>
            <pre className="whitespace-pre-wrap font-mono leading-snug">{error}</pre>
          </div>
        ) : null}
      </div>
    </section>
  )
}

function MapCard({ map, active, onClick }: { map: MapDef; active: boolean; onClick: () => void }) {
  return (
    <button
      data-demo-target={`map-${map.id}`}
      onClick={onClick}
      className={`group w-full text-left border transition-all relative overflow-hidden ${
        active
          ? 'border-[var(--gold)] shadow-[inset_0_0_0_1px_rgba(212,160,76,0.20)]'
          : 'border-[var(--border-soft)] hover:border-[var(--border-strong)]'
      }`}
    >
      {/* Thumbnail */}
      <div className="relative">
        <MapThumbnail map={map} height={64} />
        {active ? (
          <div className="absolute top-1 left-1 px-1 py-px text-[8px] tracking-[0.22em] bg-[var(--gold)] text-black font-bold">
            ACTIVE
          </div>
        ) : null}
        <div className="absolute top-1 right-1 flex">
          {Array.from({ length: 4 }).map((_, i) => (
            <span
              key={i}
              className="text-[10px] leading-none"
              style={{ color: i < difficultySkulls(map.difficulty) ? difficultyColor(map.difficulty) : 'rgba(255,255,255,0.15)' }}
            >
              ☠
            </span>
          ))}
        </div>
        {/* Gradient overlay for legibility */}
        <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-black/85 to-transparent pointer-events-none" />
        <div className="absolute bottom-1 left-2 right-2 flex items-end justify-between">
          <div>
            <div className="text-[12px] font-medium text-white leading-tight">{map.name}</div>
            <div className="text-[9px] tracking-[0.16em] text-white/65">
              {map.zone.toUpperCase()} · {timeOfDayMeta(map.timeOfDay).label} · {map.visibilityMeters}m
            </div>
          </div>
        </div>
      </div>
      {/* Bottom strip with key reqs */}
      <div className="px-2 py-1.5 bg-[#0A0E16] flex items-center justify-between text-[10px]">
        <span className="text-[var(--text-muted)] tabular-nums tnum">≥ {map.recommendedPower.toLocaleString()}</span>
        {map.hardRequirements.length > 0 ? (
          <span className="flex items-center gap-1 text-[var(--warn)]">
            <WarningIcon size={11} />
            <span>{map.hardRequirements.length} 硬性</span>
          </span>
        ) : (
          <span className="text-[var(--text-muted)]">无硬性</span>
        )}
      </div>
    </button>
  )
}

// =====================================================================
// CENTER — Map hero + recommendation
// =====================================================================

interface CenterColumnProps {
  selectedMap: MapDef | null
  recommendation: LoadoutRecommendation | null
  loading: boolean
  equipmentById: Map<string, Equipment>
  ownedEquipment: Equipment[]
  intent: string
  onApplySwap: (index: number, newItemId: string, analysis: CostAnalysis) => void
}

function CenterColumn(props: CenterColumnProps) {
  const { selectedMap, recommendation, loading, equipmentById, ownedEquipment, intent, onApplySwap } = props

  return (
    <section className="flex flex-col gap-3 min-h-0">
      <MapHero map={selectedMap} />
      <div className="flex-1 min-h-0">
        {recommendation ? (
          <TacticalCard
            recommendation={recommendation}
            equipmentById={equipmentById}
            ownedEquipment={ownedEquipment}
            targetMapId={selectedMap?.id ?? null}
            userIntent={intent}
            loading={loading}
            onAdopt={() => {}}
            onReroll={() => {}}
            onApplySwap={onApplySwap}
            hideFooterActions
          />
        ) : (
          <EmptyRecommendation loading={loading} hasMap={selectedMap !== null} />
        )}
      </div>
    </section>
  )
}

function MapHero({ map }: { map: MapDef | null }) {
  if (!map) {
    return (
      <div className="panel-hi h-56 relative overflow-hidden hud-corners">
        <span className="hud-bl" />
        <div className="absolute inset-0 grid-bg opacity-40" />
        <div className="relative h-full flex items-center justify-center text-center">
          <div>
            <div className="text-[var(--text-muted)] text-[40px] mb-2 opacity-50">◌</div>
            <div className="text-[12px] tracking-[0.22em] text-[var(--text-muted)]">未锁定目标</div>
            <div className="text-[10px] tracking-wider text-[var(--text-muted)]/70 mt-1">从左侧选择一张地图</div>
          </div>
        </div>
      </div>
    )
  }

  const tod = timeOfDayMeta(map.timeOfDay)

  return (
    <div className="panel relative overflow-hidden hud-corners scanlines">
      <span className="hud-bl" />

      {/* Map art */}
      <div className="relative">
        <MapArt map={map} height={220} />
        {/* Gradient bottom fade */}
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/85 to-transparent pointer-events-none" />

        {/* Top-left label */}
        <div className="absolute top-3 left-3 right-3 flex items-start justify-between">
          <div>
            <div className="text-[9px] tracking-[0.30em] text-[var(--gold)] opacity-80">
              目标 · TARGET
            </div>
            <div className="text-[20px] font-medium text-white mt-0.5 leading-none">
              {map.name}
            </div>
            <div className="flex items-center gap-2 mt-1.5">
              <tod.Icon size={13} className="text-[var(--text-dim)]" />
              <span className="text-[10px] tracking-[0.18em] text-[var(--text-dim)]">{tod.label} · 视野 {map.visibilityMeters}m</span>
              <span className="text-[var(--border-strong)]">|</span>
              <EyeIcon size={13} className="text-[var(--text-dim)]" />
              <span className="text-[10px] tracking-[0.18em] text-[var(--text-dim)]">
                敌情 {map.enemyDensity === 'sparse' ? '稀疏' : map.enemyDensity === 'moderate' ? '中等' : '密集'}
              </span>
              <span className="text-[var(--border-strong)]">|</span>
              <ExtractionIcon size={13} className="text-[#4ADE80]" />
              <span className="text-[10px] tracking-[0.18em] text-[var(--text-dim)]">{map.extractionPoints} 撤离点</span>
            </div>
          </div>

          {/* Difficulty hex */}
          <div className="text-right">
            <div
              className="inline-flex items-center gap-1.5 px-2 py-1 border"
              style={{ borderColor: difficultyColor(map.difficulty), background: `${difficultyColor(map.difficulty)}18` }}
            >
              <SkullIcon size={12} style={{ color: difficultyColor(map.difficulty) }} />
              <span className="text-[10px] tracking-[0.20em] font-medium" style={{ color: difficultyColor(map.difficulty) }}>
                {difficultyLabel(map.difficulty)}
              </span>
            </div>
            <div className="text-[9px] tracking-[0.20em] text-[var(--text-muted)] mt-1 tabular-nums tnum">
              建议 ≥ {map.recommendedPower.toLocaleString()} 战力
            </div>
          </div>
        </div>

        {/* Bottom-left: hard reqs (if any) */}
        {map.hardRequirements.length > 0 ? (
          <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between gap-3">
            <div className="flex-1 min-w-0">
              <div className="text-[9px] tracking-[0.22em] text-[var(--warn)] mb-0.5 flex items-center gap-1">
                <WarningIcon size={11} />
                <span>硬性要求 · HARD REQ</span>
              </div>
              <div className="text-[11px] text-white truncate" title={map.hardRequirements.map(r => r.description).join(' · ')}>
                {map.hardRequirements.map(r => r.description).join(' · ')}
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {/* Loot strip */}
      <div className="px-3 py-2 border-t border-[var(--border-soft)] bg-[#0A0E16]/70 flex items-center gap-2">
        <span className="text-[9px] tracking-[0.22em] text-[var(--text-muted)] shrink-0">标志掉落 · LOOT</span>
        <div className="flex gap-1 overflow-x-auto">
          {map.signatureLoot.map((loot) => (
            <span key={loot} className="px-1.5 py-0.5 text-[10px] border border-[var(--border-soft)] text-[var(--text-dim)] whitespace-nowrap">
              {loot}
            </span>
          ))}
        </div>
        <span className="flex-1" />
        <span className="text-[9px] tracking-[0.22em] text-[var(--text-muted)]">已知风险</span>
        <span className="text-[10px] text-[var(--text-dim)] truncate max-w-[260px]" title={map.knownHazards.join(' · ')}>
          {map.knownHazards.join(' · ')}
        </span>
      </div>
    </div>
  )
}

function EmptyRecommendation({ loading, hasMap }: { loading: boolean; hasMap: boolean }) {
  return (
    <div className="panel h-full flex flex-col items-center justify-center text-center px-8 py-10 relative overflow-hidden hud-corners scanlines">
      <span className="hud-bl" />
      <div className="absolute inset-0 grid-bg opacity-40 pointer-events-none" />
      <div className="relative">
        {loading ? (
          <>
            <div className="mx-auto mb-4">
              <CompanionVisor size={68} state="thinking" />
            </div>
            <div className="text-[14px] tracking-[0.18em] text-[var(--advisor)]">副官分析中...</div>
            <div className="text-[10px] tracking-[0.22em] text-[var(--text-muted)] mt-2">
              读取玩家档案 · 解析装备 · 评估地图威胁
            </div>
          </>
        ) : !hasMap ? (
          <>
            <div className="mx-auto mb-4 opacity-50">
              <CompanionVisor size={56} state="idle" />
            </div>
            <div className="text-[14px] tracking-[0.18em] text-[var(--text-dim)]">等待目标锁定</div>
            <div className="text-[11px] tracking-wider text-[var(--text-muted)] mt-2 max-w-xs leading-relaxed">
              从左侧地图列表中选择一张图,副官会立刻给你做战前简报
            </div>
          </>
        ) : (
          <>
            <div className="mx-auto mb-4">
              <CompanionVisor size={56} state="speaking" />
            </div>
            <div className="text-[14px] tracking-[0.18em] text-[var(--advisor)]">就绪</div>
            <div className="text-[11px] tracking-wider text-[var(--text-muted)] mt-2 max-w-xs leading-relaxed">
              在左侧意图栏告诉副官你打算干嘛,然后点请求方案
            </div>
          </>
        )}
      </div>
    </div>
  )
}

// =====================================================================
// RIGHT — Player profile + inventory
// =====================================================================

function ProfileColumn({ ownedEquipment }: { ownedEquipment: Equipment[] }) {
  // The Companion floats at bottom-right and will overlay the bottom of this
  // column when expanded. Default state is collapsed (small avatar), so the
  // inventory remains fully visible most of the time.
  return (
    <section className="flex flex-col gap-3 min-h-0">
      <PlayerPanel />
      <InventoryPanel ownedEquipment={ownedEquipment} />
    </section>
  )
}

function PlayerPanel() {
  const { combatStats: cs } = mockPlayer
  return (
    <section data-demo-zone="player" className="panel flex-shrink-0 hud-corners">
      <span className="hud-bl" />
      <PanelHeader title="战术档案" subtitle="OPERATOR" />

      {/* Top: large portrait + identity */}
      <div className="px-3 pt-3 pb-2 flex items-stretch gap-3 border-b border-[var(--border-faint)]">
        <PlayerPortrait size={72} />
        <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
          <div>
            <div className="text-[14px] font-medium text-white leading-none">{mockPlayer.callsign}</div>
            <div className="text-[10px] tracking-[0.22em] text-[var(--text-muted)] mt-1 flex items-center gap-1.5">
              <FactionEmblem faction={mockPlayer.faction} size={11} className="text-[var(--gold-hi)]" />
              <span>{mockPlayer.faction.toUpperCase()}</span>
            </div>
          </div>
          {/* Level bar */}
          <div className="mt-2">
            <div className="flex justify-between text-[9px] tracking-[0.20em] text-[var(--text-muted)] mb-0.5">
              <span>LV.{mockPlayer.level}</span>
              <span className="text-[var(--gold)]">{mockPlayer.level} / 50</span>
            </div>
            <div className="h-1 bg-[#0A0E16] border border-[var(--border-faint)] relative overflow-hidden">
              <div
                className="absolute inset-y-0 left-0"
                style={{
                  width: `${(mockPlayer.level / 50) * 100}%`,
                  background: 'linear-gradient(90deg, var(--gold) 0%, var(--gold-hi) 100%)',
                  boxShadow: '0 0 6px var(--gold-glow)',
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Combat stats */}
      <div className="px-3 py-2.5 border-b border-[var(--border-faint)] space-y-1.5">
        <StatRow label="准头" value={cs.accuracy} tone="gold" />
        <StatRow label="侵略性" value={cs.aggression} tone="blue" />
        <StatRow label="生存" value={cs.survivalScore} tone="green" suffix="%" />
        <div className="flex justify-between text-[10px] text-[var(--text-dim)] pt-1">
          <span>平均战斗</span>
          <span className="tabular-nums tnum">{cs.avgRaidDurationMin} 分钟</span>
        </div>
      </div>

      {/* Profile tags */}
      <div className="px-3 py-2.5 border-b border-[var(--border-faint)]">
        <SectionLabel>玩家画像 · PROFILE</SectionLabel>
        <div className="mt-1.5 flex flex-wrap gap-1">
          {mockPlayer.playstyleHints.map((h) => (
            <span
              key={h}
              className="px-1.5 py-0.5 text-[10px] border border-[var(--advisor-dim)] bg-[var(--advisor-dim)] text-[var(--advisor)]"
            >
              # {h}
            </span>
          ))}
        </div>
      </div>

      {/* Recent raids */}
      <div className="px-3 py-2.5">
        <SectionLabel>近期战斗 · RECENT RAIDS</SectionLabel>
        <ul className="mt-1.5 space-y-0.5">
          {mockPlayer.recentRaids.slice(0, 5).map((r, idx) => (
            <RaidRow key={idx} raid={r} />
          ))}
        </ul>
      </div>
    </section>
  )
}

function StatRow({ label, value, tone, suffix }: { label: string; value: number; tone: 'gold' | 'blue' | 'green'; suffix?: string }) {
  const color =
    tone === 'gold' ? 'var(--gold)' :
    tone === 'blue' ? 'var(--blue-hi)' :
                      'var(--good)'
  const pct = clamp(value, 0, 100)
  return (
    <div className="flex items-center gap-2 text-[11px]">
      <span className="w-14 text-[var(--text-dim)]">{label}</span>
      <div className="flex-1 h-1.5 bg-[#0A0E16] border border-[var(--border-faint)] relative overflow-hidden">
        <div
          className="absolute top-0 left-0 bottom-0 bar-fill"
          style={{
            width: `${pct}%`,
            background: `linear-gradient(90deg, ${color} 0%, ${color}88 100%)`,
            boxShadow: `0 0 6px ${color}66`,
          }}
        />
      </div>
      <span className="w-10 text-right tabular-nums tnum text-[var(--text)]">
        {value}{suffix ?? ''}
      </span>
    </div>
  )
}

function RaidRow({ raid }: { raid: RaidRecord }) {
  const map = mockMaps.find((m) => m.id === raid.mapId)
  const meta = outcomeMeta(raid.outcome)
  return (
    <li
      className="flex items-center gap-2 text-[11px] px-2 py-1 border-l-2"
      style={{ borderLeftColor: meta.color, background: 'rgba(10, 14, 22, 0.40)' }}
    >
      <span className="w-7 text-[9px] tracking-[0.20em] font-medium" style={{ color: meta.color }}>
        {meta.label}
      </span>
      <span className="flex-1 truncate text-[var(--text-dim)]">{map?.name ?? raid.mapId}</span>
      <span className="text-[10px] text-[var(--text-muted)] tabular-nums tnum">{raid.durationMin}m</span>
      <RaidValue raid={raid} />
    </li>
  )
}

function RaidValue({ raid }: { raid: RaidRecord }) {
  if (raid.outcome === 'aborted') {
    return <span className="w-14 text-right text-[var(--text-muted)]">—</span>
  }
  if (raid.outcome === 'extracted') {
    return <span className="w-14 text-right text-[var(--good)] tabular-nums tnum">+{raid.lootValue.toLocaleString()}</span>
  }
  return <span className="w-14 text-right text-[var(--danger)] tabular-nums tnum">-{raid.lossValue.toLocaleString()}</span>
}

function InventoryPanel({ ownedEquipment }: { ownedEquipment: Equipment[] }) {
  const bySlot = useMemo(() => {
    const map = new Map<EquipSlot, Equipment[]>()
    for (const e of ownedEquipment) {
      const list = map.get(e.type) ?? []
      list.push(e)
      map.set(e.type, list)
    }
    return map
  }, [ownedEquipment])

  return (
    <section data-demo-zone="inventory" className="panel flex-1 min-h-0 flex flex-col hud-corners">
      <span className="hud-bl" />
      <PanelHeader
        title="装备清单"
        subtitle="ARMORY"
        right={
          <span className="text-[10px] tracking-[0.20em] text-[var(--text-muted)] tabular-nums tnum">
            {ownedEquipment.length} 件
          </span>
        }
      />

      <div className="flex-1 overflow-y-auto px-3 py-2.5 space-y-2">
        {SLOT_ORDER.map((slot) => {
          const items = bySlot.get(slot) ?? []
          if (items.length === 0) return null
          return (
            <div key={slot}>
              <div className="text-[9px] tracking-[0.22em] text-[var(--text-muted)] mb-1 flex items-center gap-1.5">
                <SlotIcon slot={slot} size={11} className="text-[var(--text-muted)]" />
                <span>{SLOT_LABEL[slot]}</span>
                <span className="text-[var(--text-muted)]/60">· {items.length}</span>
              </div>
              <ul className="space-y-0.5">
                {items.map((e) => (
                  <InventoryItem key={e.id} item={e} />
                ))}
              </ul>
            </div>
          )
        })}
      </div>
    </section>
  )
}

function InventoryItem({ item }: { item: Equipment }) {
  return (
    <li
      className="flex items-center gap-2 px-1.5 py-1 text-[11px] border-l-2 hover:bg-[#131A26] transition-colors"
      style={{ borderLeftColor: tierColor(item.tier) }}
      title={`${item.name} · ${tierLabel(item.tier)}`}
    >
      <SlotIcon slot={item.type} size={13} style={{ color: tierColor(item.tier), opacity: 0.85 }} />
      <span className="flex-1 truncate text-[var(--text-dim)]">{item.name}</span>
      <span className="text-[9px] font-mono" style={{ color: tierColor(item.tier) }}>
        T{item.tier}
      </span>
    </li>
  )
}

// =====================================================================
// Bottom status bar
// =====================================================================

interface StatusBarProps {
  selectedMap: MapDef | null
  recommendation: LoadoutRecommendation | null
  loading: boolean
  onReroll: () => void
  onAdopt: () => void
}

function StatusBar({ selectedMap, recommendation, loading, onReroll, onAdopt }: StatusBarProps) {
  return (
    <footer className="h-[88px] flex-shrink-0 border-t border-[var(--border-soft)] bg-gradient-to-t from-[#0A0E16] to-[#0E1320] flex items-center px-6 gap-6 relative">
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[var(--gold-dim)] to-transparent" />

      <div className="flex items-center gap-5">
        <div className="w-[3px] h-12 bg-[var(--gold)] shadow-[0_0_10px_var(--gold-glow)]" />
        {selectedMap ? (
          <>
            <div>
              <div className="text-[11px] tracking-[0.22em] text-[var(--text-muted)]">当前目标 · TARGET</div>
              <div className="text-[17px] mt-1 text-white font-medium">
                {selectedMap.name}
                <span className="ml-2.5 text-[13px]" style={{ color: difficultyColor(selectedMap.difficulty) }}>
                  {difficultyLabel(selectedMap.difficulty)}
                </span>
              </div>
            </div>
            <div className="w-px h-11 bg-[var(--border-soft)]" />
            <div>
              <div className="text-[11px] tracking-[0.22em] text-[var(--text-muted)]">玩家信用点 · CREDITS</div>
              <div className="text-[17px] mt-1 tabular-nums tnum text-[var(--gold)] font-medium flex items-center gap-2">
                <CreditIcon size={17} />
                {mockPlayer.credits.toLocaleString()}
              </div>
            </div>
            {recommendation ? (
              <>
                <div className="w-px h-11 bg-[var(--border-soft)]" />
                <div>
                  <div className="text-[11px] tracking-[0.22em] text-[var(--text-muted)]">配装总价 · LOADOUT</div>
                  <div className="text-[17px] mt-1 tabular-nums tnum text-white font-medium">
                    {recommendation.estimated.totalValue.toLocaleString()}
                    <span className="text-[12px] text-[var(--text-muted)] ml-2">
                      ({Math.round(recommendation.estimated.totalValue / mockPlayer.credits * 100)}%)
                    </span>
                  </div>
                </div>
              </>
            ) : null}
          </>
        ) : (
          <div>
            <div className="text-[11px] tracking-[0.22em] text-[var(--text-muted)]">状态 · STATUS</div>
            <div className="text-[15px] mt-1 text-[var(--text-dim)]">未锁定目标</div>
          </div>
        )}
      </div>

      <div className="flex-1" />

      <div className="flex items-center gap-3">
        {loading ? (
          <div className="px-5 h-12 flex items-center text-[14px] tracking-[0.20em] text-[var(--advisor)] border border-[var(--advisor-dim)] bg-[var(--advisor-dim)] gap-2.5">
            <span className="inline-block w-2.5 h-2.5 bg-[var(--advisor)] animate-pulse" />
            AI 推理中
          </div>
        ) : recommendation ? (
          <>
            <button
              onClick={onReroll}
              className="btn-ghost px-5 h-12 text-[13.5px] tracking-[0.18em]"
            >
              ↻ 重新推理
            </button>
            <button
              data-demo-target="adopt"
              onClick={onAdopt}
              className="btn-primary px-8 h-12 text-[15px] tracking-[0.22em] min-w-[220px]"
            >
              接受方案 →
            </button>
          </>
        ) : (
          <div className="text-[12.5px] tracking-[0.18em] text-[var(--text-muted)] px-5">
            选择目标 + 提交意图后启用
          </div>
        )}
      </div>
    </footer>
  )
}

// =====================================================================
// Shared atoms
// =====================================================================

function PanelHeader({
  title, subtitle, right, accent = 'gold',
}: { title: string; subtitle: string; right?: React.ReactNode; accent?: 'gold' | 'advisor' }) {
  const accentColor = accent === 'advisor' ? 'var(--advisor)' : 'var(--gold)'
  return (
    <div className="h-10 flex items-center justify-between px-3 border-b border-[var(--border-faint)] bg-gradient-to-b from-[#141B2A] to-transparent">
      <div className="flex items-baseline gap-2">
        <span className="text-[12.5px] font-medium tracking-[0.10em] text-white">{title}</span>
        <span
          className="text-[9px] tracking-[0.30em]"
          style={{ color: accentColor, opacity: 0.7 }}
        >
          / {subtitle}
        </span>
      </div>
      {right ?? null}
    </div>
  )
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <div className="section-label">{children}</div>
}
