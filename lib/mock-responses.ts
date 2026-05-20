// Mock response generator for the three AI endpoints (recommend / cost / chat).
// No external API calls — purely deterministic responses based on input.
// Tuned to demonstrate the three "AI moments" from the demo script:
//   1. Intent comprehension — interpret "我比较菜" as conservative play
//   2. Tradeoff explanation — explain AKM ↔ MP5 swap in context
//   3. Cross-scenario reasoning — switching maps yields different plans

import type { CostAnalysis } from './cost'
import { mockEquipment, mockMaps, mockPlayer } from './mock-data'
import type {
  Equipment,
  EquipSlot,
  LoadoutRecommendation,
  RecommendedItem,
  Risk,
} from './types'

// =====================================================================
// /api/recommend — Loadout recommendation
// =====================================================================

interface RecommendInput {
  targetMapId: string
  userIntent: string
}

function eq(id: string): Equipment | undefined {
  return mockEquipment.find((e) => e.id === id)
}

function totalValue(items: readonly RecommendedItem[]): number {
  return items.reduce((sum, it) => sum + (eq(it.itemId)?.marketValue ?? 0), 0)
}

// Heuristic flag: does the player describe themselves as cautious / new?
function isCautiousIntent(intent: string): boolean {
  const text = intent.toLowerCase()
  return /菜|新手|怕死|害怕|不熟|第一次|刚玩|保守|稳/.test(text)
}

// Heuristic flag: does the player describe themselves as aggressive?
function isAggressiveIntent(intent: string): boolean {
  const text = intent.toLowerCase()
  return /刚|莽|冲|压制|秒|快进|高收益|猛/.test(text)
}

function buildAbandonedDocks(intent: string): LoadoutRecommendation {
  const cautious = isCautiousIntent(intent)
  const loadout: RecommendedItem[] = cautious
    ? [
        { slot: 'primary',   itemId: 'e_mp5',           note: '海岸近距离,MP5 轻便好控' },
        { slot: 'secondary', itemId: 'e_glock',         note: '常规备用' },
        { slot: 'helmet',    itemId: 'e_helmet_lvl3',   note: '中型头盔够用' },
        { slot: 'armor',     itemId: 'e_armor_lvl4',    note: '重护甲 — 怕死优先稳' },
        { slot: 'medical',   itemId: 'e_bandage',       note: '基础止血' },
        { slot: 'utility',   itemId: 'e_flashlight',    note: '白昼图用不到' },
        { slot: 'backpack',  itemId: 'e_backpack_mid',  note: '中号容量' },
      ]
    : [
        { slot: 'primary',   itemId: 'e_akm',           note: '中距离压制' },
        { slot: 'secondary', itemId: 'e_glock',         note: '常规备用' },
        { slot: 'helmet',    itemId: 'e_helmet_lvl3',   note: '基础防护' },
        { slot: 'armor',     itemId: 'e_armor_lvl4',    note: '挡 AI 巡逻队' },
        { slot: 'medical',   itemId: 'e_bandage',       note: '基础止血' },
        { slot: 'utility',   itemId: 'e_flare',         note: '撤离信号' },
        { slot: 'backpack',  itemId: 'e_backpack_mid',  note: '中号容量' },
      ]

  const rationale = cautious
    ? '废弃船坞低难度白昼,新手友好。给你 MP5 轻装 + 重护甲组合 — 怕死优先稳。'
    : '废弃船坞难度低,白昼能见度 300m。AKM 中距离压制 + 重护甲挡 AI 巡逻队足够。'

  const risks: Risk[] = [
    {
      type: cautious ? 'firepower' : 'mobility',
      severity: 'low',
      description: cautious
        ? 'MP5 远程弱,但本图近距离遭遇为主'
        : 'AKM + 重护甲偏重,机动一般',
    },
  ]

  return {
    loadout,
    rationale,
    risks,
    gaps: [],
    alternatives: [
      {
        label: '极轻装 — 全身仅 MP5+ 绷带',
        tradeoff: '机动拉满,防护近乎为零',
        loadout: [
          { slot: 'primary',  itemId: 'e_mp5',     note: null },
          { slot: 'medical',  itemId: 'e_bandage', note: null },
        ],
      },
    ],
    estimated: {
      firepower: cautious ? 52 : 70,
      protection: 76,
      mobility: cautious ? 62 : 48,
      medicalCoverage: 30,
      totalValue: totalValue(loadout),
      survivalEstimate: 'high',
    },
  }
}

function buildCoastalRuins(intent: string): LoadoutRecommendation {
  const cautious = isCautiousIntent(intent)
  const loadout: RecommendedItem[] = [
    { slot: 'primary',   itemId: 'e_akm',           note: '黄昏中距离最稳' },
    { slot: 'secondary', itemId: 'e_glock',         note: '近战补刀' },
    { slot: 'helmet',    itemId: 'e_helmet_lvl3',   note: '中防护' },
    { slot: 'armor',     itemId: 'e_armor_lvl4',    note: '挡中型巡逻队' },
    { slot: 'medical',   itemId: 'e_bandage',       note: '止血基础' },
    { slot: 'utility',   itemId: 'e_flashlight',    note: '黄昏视野辅助' },
    { slot: 'backpack',  itemId: 'e_backpack_mid',  note: '中号容量' },
  ]

  const rationale = cautious
    ? '海岸废墟黄昏 80m 视野,中型巡逻队 + 偶发玩家。怕死配 AKM + 重护甲,稳为主。'
    : '海岸废墟中等难度,AKM 在 80m 视野下中距离压制效率最高。'

  const risks: Risk[] = [
    {
      type: 'mobility',
      severity: 'medium',
      description: 'AKM + 重护甲 + 背包负重偏高,坍塌区机动差',
    },
    {
      type: 'medical',
      severity: 'low',
      description: '只带绷带,无止痛,长战斗续航有限',
    },
  ]

  return {
    loadout,
    rationale,
    risks,
    gaps: [
      {
        missing: '止痛剂',
        suggestion: '建议补一支吗啡,提高长战斗续航',
        costEstimate: 180,
      },
    ],
    alternatives: [
      {
        label: '提机动 — 改 MP5 卸护甲',
        tradeoff: '机动 +20,中距离压制几乎没了',
        loadout: [
          { slot: 'primary', itemId: 'e_mp5',           note: null },
          { slot: 'helmet',  itemId: 'e_helmet_lvl3',   note: null },
        ],
      },
    ],
    estimated: {
      firepower: 70,
      protection: 76,
      mobility: 44,
      medicalCoverage: 30,
      totalValue: totalValue(loadout),
      survivalEstimate: 'medium',
    },
  }
}

function buildCoreBlacksite(intent: string): LoadoutRecommendation {
  // Player does NOT own nightvision (e_nvg) — this is the killer constraint.
  const ownsNVG = mockEquipment.some((e) => e.id === 'e_nvg' && e.owned)
  const cautious = isCautiousIntent(intent)

  const loadout: RecommendedItem[] = [
    { slot: 'primary',   itemId: 'e_akm',           note: '中距离主火力' },
    { slot: 'secondary', itemId: 'e_glock',         note: '近距离备用' },
    { slot: 'helmet',    itemId: 'e_helmet_lvl3',   note: '中型头盔' },
    { slot: 'armor',     itemId: 'e_armor_lvl4',    note: '重型护甲,挡精英巡逻队' },
    { slot: 'medical',   itemId: 'e_bandage',       note: '基础止血(库存有限)' },
    { slot: 'utility',   itemId: 'e_flashlight',    note: '凑合用,远程暴露目标' },
    { slot: 'backpack',  itemId: 'e_backpack_mid',  note: '中号容量' },
  ]

  const risks: Risk[] = []
  if (!ownsNVG) {
    risks.push({
      type: 'hardBlocker',
      severity: 'high',
      description: '夜间能见度 8m 且无夜视仪,几乎看不见敌人',
    })
  }
  risks.push({
    type: 'overspend',
    severity: 'medium',
    description: '总价 ~13k cr ≈ 你 105% 信用点,死了损失大',
  })
  risks.push({
    type: 'firepower',
    severity: 'medium',
    description: '缺 DMR 远程,80m+ 精英巡逻队难压制',
  })

  const rationale = cautious
    ? '你说自己怕死且新手,但核心区夜间 + 无夜视仪 = 禁出战级风险。先去蹲一台 GPNVG-18 再来。'
    : '核心区极高风险。重装方案就绪,但你没夜视仪 — 这是关键短板,务必先解决。'

  return {
    loadout,
    rationale,
    risks: risks.slice(0, 3),
    gaps: [
      {
        missing: 'GPNVG-18 夜视仪',
        suggestion: '本图禁止出战必备;市价 ~7,800 cr,或蹲折扣',
        costEstimate: 7800,
      },
      {
        missing: 'SR-25 DMR',
        suggestion: '压制 100m+ 精英巡逻队,值得长期投资',
        costEstimate: 5800,
      },
    ],
    alternatives: [
      {
        label: '改去废弃船坞 — 难度匹配你目前水平',
        tradeoff: '收益降 60%,但生存率拉高 3 倍',
        loadout: [
          { slot: 'primary',  itemId: 'e_akm',           note: null },
          { slot: 'helmet',   itemId: 'e_helmet_lvl3',   note: null },
          { slot: 'medical',  itemId: 'e_bandage',       note: null },
        ],
      },
      {
        label: '极保守 — MP5 + 绷带裸装',
        tradeoff: '死了不亏,但战斗力极弱',
        loadout: [
          { slot: 'primary', itemId: 'e_mp5',     note: null },
          { slot: 'medical', itemId: 'e_bandage', note: null },
        ],
      },
    ],
    estimated: {
      firepower: 72,
      protection: 78,
      mobility: 48,
      medicalCoverage: 28,
      totalValue: totalValue(loadout),
      survivalEstimate: 'low',
    },
  }
}

export function buildMockRecommendation({ targetMapId, userIntent }: RecommendInput): LoadoutRecommendation {
  switch (targetMapId) {
    case 'm_abandoned_docks': return buildAbandonedDocks(userIntent)
    case 'm_coastal_ruins':   return buildCoastalRuins(userIntent)
    case 'm_core_blacksite':  return buildCoreBlacksite(userIntent)
    default: {
      // Fallback for unknown maps
      const map = mockMaps[0]
      return buildAbandonedDocks(userIntent || map.name)
    }
  }
}

// =====================================================================
// /api/cost — Swap analysis
// =====================================================================

interface CostInput {
  targetMapId: string
  userIntent: string
  slot: EquipSlot
  fromItemId: string
  toItemId: string
}

interface NotableSwap {
  delta: CostAnalysis['delta']
  verdict: CostAnalysis['verdict']
  reasoning: string
}

const NOTABLE_SWAPS: Record<string, NotableSwap> = {
  'e_akm->e_mp5': {
    delta: { firepower: -22, protection: 0, mobility: +15, medicalCoverage: 0 },
    verdict: 'caution',
    reasoning: 'MP5 在 8m 巷战胜过 AKM,但 80m+ 精英巡逻队几乎打不动 — 看你打法。',
  },
  'e_mp5->e_akm': {
    delta: { firepower: +22, protection: 0, mobility: -15, medicalCoverage: 0 },
    verdict: 'go',
    reasoning: 'AKM 中距离统治力强,机动小损可以接受。',
  },
  'e_armor_lvl4->e_helmet_lvl3': {
    delta: { firepower: 0, protection: -10, mobility: +12, medicalCoverage: 0 },
    verdict: 'no',
    reasoning: '槽位不匹配 — 不要拿头盔换护甲,核心区精英巡逻队会一发带走。',
  },
  'e_bandage->e_painkiller': {
    delta: { firepower: 0, protection: 0, mobility: +3, medicalCoverage: -5 },
    verdict: 'caution',
    reasoning: '止痛能短时提速,但不能止血。建议两个都带。',
  },
}

// Generic delta calculation from item stats
function genericDelta(from: Equipment, to: Equipment): CostAnalysis['delta'] {
  const fireDelta = (to.stats.firepower ?? 0) - (from.stats.firepower ?? 0)
  const protDelta = (to.stats.protection ?? 0) - (from.stats.protection ?? 0)
  // mobility scales inverse to weight (lighter = better)
  const mobDelta = Math.round((from.stats.weight - to.stats.weight) * 4)
  // medical coverage — if both medical, similar; if upgrading effect tier slightly +
  const medDelta = from.type === 'medical' && to.type === 'medical'
    ? (to.tier - from.tier) * 5
    : 0
  return {
    firepower: Math.max(-40, Math.min(40, fireDelta)),
    protection: Math.max(-30, Math.min(30, protDelta)),
    mobility: Math.max(-25, Math.min(25, mobDelta)),
    medicalCoverage: Math.max(-30, Math.min(30, medDelta)),
  }
}

function summarizeVerdict(delta: CostAnalysis['delta']): CostAnalysis['verdict'] {
  const total = delta.firepower + delta.protection + delta.mobility + delta.medicalCoverage
  const hasMajorDownside =
    delta.firepower < -15 || delta.protection < -15 || delta.mobility < -15 || delta.medicalCoverage < -15
  const hasMajorUpside =
    delta.firepower > 15 || delta.protection > 15 || delta.mobility > 15 || delta.medicalCoverage > 15
  if (total >= 15 && !hasMajorDownside) return 'go'
  if (total <= -15 && !hasMajorUpside) return 'no'
  return 'caution'
}

function genericReasoning(from: Equipment, to: Equipment, delta: CostAnalysis['delta']): string {
  const parts: string[] = []
  if (delta.firepower > 5)  parts.push(`火力 +${delta.firepower}`)
  if (delta.firepower < -5) parts.push(`火力 ${delta.firepower}`)
  if (delta.protection > 5)  parts.push(`防护 +${delta.protection}`)
  if (delta.protection < -5) parts.push(`防护 ${delta.protection}`)
  if (delta.mobility > 5)  parts.push(`机动 +${delta.mobility}`)
  if (delta.mobility < -5) parts.push(`机动 ${delta.mobility}`)
  if (parts.length === 0) return `${from.name} → ${to.name} 几乎平替,看你偏好。`
  return `${from.name} → ${to.name}:${parts.join(' / ')}。整体${summarizeVerdict(delta) === 'go' ? '推荐换' : summarizeVerdict(delta) === 'no' ? '不建议' : '看情况'}。`
}

export function buildMockCost(input: CostInput): CostAnalysis {
  const key = `${input.fromItemId}->${input.toItemId}`
  const hardcoded = NOTABLE_SWAPS[key]
  if (hardcoded) {
    return {
      delta: hardcoded.delta,
      verdict: hardcoded.verdict,
      reasoning: hardcoded.reasoning,
    }
  }
  const from = eq(input.fromItemId)
  const to = eq(input.toItemId)
  if (!from || !to) {
    return {
      delta: { firepower: 0, protection: 0, mobility: 0, medicalCoverage: 0 },
      verdict: 'caution',
      reasoning: '装备数据不全,无法精确评估。',
    }
  }
  const delta = genericDelta(from, to)
  const verdict = summarizeVerdict(delta)
  return {
    delta,
    verdict,
    reasoning: genericReasoning(from, to, delta),
  }
}

// =====================================================================
// /api/chat — Free-form companion Q&A
// =====================================================================

interface ChatTrigger {
  match: (text: string) => boolean
  reply: string
}

const CHAT_TRIGGERS: ChatTrigger[] = [
  {
    match: (t) => /夜视|nvg|gpnvg|看不见|视野|能见度/.test(t),
    reply: '核心区夜间能见度 8m,没夜视仪等于盲打。要么先去蹲一台 GPNVG-18,要么换图。',
  },
  {
    match: (t) => /怕死|损失|信用|cr|钱|破产|阵亡/.test(t),
    reply: '你信用点 12,400,推荐配装总价控制在 8k 以内 (~65%) 较安全。超 70% 就一次阵亡能让你血亏。',
  },
  {
    match: (t) => /推荐|建议|怎么|应该|配什么/.test(t),
    reply: '看地图:废弃船坞轻装就够;海岸废墟带 AKM + 中防护;核心区先解决夜视问题再说。具体方案在中央面板。',
  },
  {
    match: (t) => /AKM|mp5|m4|武器|主武器|步枪/i.test(t),
    reply: 'AKM 在 80m 中距离稳定;MP5 在 30m 内反应更快;DMR (SR-25) 适合 100m+ 巡逻队压制。你目前没 DMR。',
  },
  {
    match: (t) => /护甲|armor|防护|头盔|血量/.test(t),
    reply: '重型护甲 Trooper-IV (防护 78) 是你目前最强项;头盔 PASGT-III 中等。再升级要凑材料。',
  },
  {
    match: (t) => /医疗|止血|绷带|药|治疗|血/.test(t),
    reply: '基础就带绷带 + 止痛;长战斗建议带急救包或手术包,核心区夜战建议双绷带。',
  },
  {
    match: (t) => /地图|map|去哪|哪张|选哪/.test(t),
    reply: '以你现在 Lv.12 + 撤离率 42%,废弃船坞 → 海岸废墟分级练;核心区先攒够 17k cr 再考虑。',
  },
  {
    match: (t) => /撤离|extract|出口|跑路/.test(t),
    reply: '核心区只有 2 个撤离点(西通道 60%、南出口 50%),建议出发前规划路线,别贪图远。',
  },
  {
    match: (t) => /你是谁|你叫|名字|介绍|hello|hi/i.test(t),
    reply: '我是副官-薇,代号 OP-VERA。基于你的档案、装备和目标地图做战前推理。有具体问题尽管问。',
  },
]

const FALLBACK_REPLIES = [
  '我懂你意思。给个具体场景或装备名我能给更精确的判断。',
  '这个问题需要更多上下文。你说的是哪张图或者哪件装备?',
  '从你现在的档案看,核心问题是没夜视仪 + 信用点偏紧。其它问题可以先按这个排序解决。',
]

export function buildMockChatReply(message: string): string {
  const text = message.toLowerCase()
  for (const trigger of CHAT_TRIGGERS) {
    if (trigger.match(text)) return trigger.reply
  }
  // Pick a deterministic fallback based on message length
  return FALLBACK_REPLIES[message.length % FALLBACK_REPLIES.length]
}

// =====================================================================
// Used to make the mock feel like an AI call. Tweakable.
// =====================================================================

export const MOCK_LATENCY = {
  recommend: 1200,
  cost: 700,
  chat: 500,
} as const

export function mockDelay(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}

// Silence unused import warning if mockPlayer is not used elsewhere
void mockPlayer
