// Loadout Copilot · Cost-analysis sub-system (AI 时刻 2)
// Used when player manually swaps an equipment in the recommendation.
// Smaller, faster LLM call — only outputs "what does this swap cost".

import { z } from 'zod'

import type {
  Equipment,
  EquipSlot,
  MapContext,
  MapDef,
  PlayerContext,
  PlayerProfile,
} from './types'
import { buildMapContext, buildPlayerContext } from './prompts'

// =====================================================================
// Schema
// =====================================================================

export const CostAnalysisSchema = z.object({
  verdict: z.enum(['go', 'caution', 'no']),
  delta: z.object({
    firepower: z.number(),
    protection: z.number(),
    mobility: z.number(),
    medicalCoverage: z.number(),
  }),
  reasoning: z.string().max(160),
})

export type CostAnalysis = z.infer<typeof CostAnalysisSchema>

// =====================================================================
// System prompt
// =====================================================================

export const COST_SYSTEM_PROMPT = `你是「Loadout Copilot」的代价评估子系统。
玩家正在战前手动调整 AI 给出的推荐配装,你要给出一个简短的"如果这样换会怎样"。

# 输入

你会拿到:
- player(玩家档案 + 风格 + 战绩摘要)
- targetMap(地图信息)
- userIntent(玩家最初描述的目标)
- baselineLoadout(AI 之前推荐的完整配装,文本化)
- swap: 玩家想从 fromItem 换到 toItem(含双方关键属性)

# 输出

只输出符合 schema 的 JSON 对象,不要 markdown 代码块,不要解释推理过程。

# 字段规则

1. verdict:
   - 'go' = 玩家这个换法合理,推荐采纳
   - 'caution' = 有利也有弊,看玩家目标
   - 'no' = 不推荐,会让出战风险显著上升

2. delta (相对于 baselineLoadout 的变化):
   - 单位是 0-100 量纲下的绝对变化值
   - 比如换更轻武器:firepower -22, mobility +15
   - 取值范围 -100 到 +100,可以是 0

3. reasoning (≤ 120 字):
   - 第一句:明确权衡(必须有正反两面,不能只说"更好"或"更糟")
   - 第二句:在玩家意图下,这个换法合不合理(指向具体场景或打法)
   - 第二人称("你"),口语化,不要用"建议""推荐""请"等中性词

# 例子

输入:玩家要去核心污染区夜间,把推荐的 AKM 换成 MP5-K。

输出:
{
  "verdict": "caution",
  "delta": { "firepower": -22, "protection": 0, "mobility": 15, "medicalCoverage": 0 },
  "reasoning": "MP5 更轻更敏捷,但 50 火力面对核心区精英不够。偷点位可以,要清 2 区守备就别换。"
}`

// =====================================================================
// Payload shape
// =====================================================================

interface LoadoutItemContext {
  slot: EquipSlot
  itemId: string
  name: string
  keyStats: string
}

interface SwapContext {
  slot: EquipSlot
  fromItemId: string
  fromName: string
  fromStats: string
  toItemId: string
  toName: string
  toStats: string
}

export interface CostPayload {
  player: PlayerContext
  targetMap: MapContext
  userIntent: string
  baselineLoadout: LoadoutItemContext[]
  swap: SwapContext
}

// =====================================================================
// Helpers — keep stat summarisation local to cost-analysis to avoid
// coupling with prompts.ts internals.
// =====================================================================

function shortStat(e: Equipment): string {
  const parts: string[] = []
  if (e.stats.firepower !== undefined) parts.push(`fire ${e.stats.firepower}`)
  if (e.stats.protection !== undefined) parts.push(`prot ${e.stats.protection}`)
  if (e.stats.range) parts.push(e.stats.range)
  if (e.stats.nightVision) parts.push('nightvision')
  if (e.stats.medicalEffect) parts.push(e.stats.medicalEffect)
  parts.push(`${e.stats.weight} wt`)
  return parts.join(' · ')
}

// =====================================================================
// Build payload
// =====================================================================

export interface BuildCostPayloadOptions {
  player: PlayerProfile
  equipment: ReadonlyArray<Equipment>
  maps: ReadonlyArray<MapDef>
  targetMapId: string
  userIntent: string
  baselineLoadout: ReadonlyArray<{ slot: EquipSlot; itemId: string }>
  swap: { slot: EquipSlot; fromItemId: string; toItemId: string }
}

export function buildCostPayload(opts: BuildCostPayloadOptions): CostPayload {
  const targetMap = opts.maps.find((m) => m.id === opts.targetMapId)
  if (!targetMap) {
    throw new Error(`Map not found: ${opts.targetMapId}`)
  }
  const equipmentById = new Map(opts.equipment.map((e) => [e.id, e]))

  const baselineLoadout: LoadoutItemContext[] = opts.baselineLoadout.map((item) => {
    const eq = equipmentById.get(item.itemId)
    return {
      slot: item.slot,
      itemId: item.itemId,
      name: eq?.name ?? item.itemId,
      keyStats: eq ? shortStat(eq) : '(unknown)',
    }
  })

  const fromEq = equipmentById.get(opts.swap.fromItemId)
  const toEq = equipmentById.get(opts.swap.toItemId)
  if (!fromEq || !toEq) {
    throw new Error(
      `Swap item not found: from=${opts.swap.fromItemId} to=${opts.swap.toItemId}`,
    )
  }

  return {
    player: buildPlayerContext(opts.player, opts.maps),
    targetMap: buildMapContext(targetMap),
    userIntent: opts.userIntent,
    baselineLoadout,
    swap: {
      slot: opts.swap.slot,
      fromItemId: opts.swap.fromItemId,
      fromName: fromEq.name,
      fromStats: shortStat(fromEq),
      toItemId: opts.swap.toItemId,
      toName: toEq.name,
      toStats: shortStat(toEq),
    },
  }
}
