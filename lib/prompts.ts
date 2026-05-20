// Loadout Copilot · Prompts & payload builders
// Source of truth: ../../03-prompts.md §1 + ../../02-data-models.md §4

import type {
  Equipment,
  InventoryItemContext,
  LLMContextPayload,
  MapContext,
  MapDef,
  MedicalEffect,
  PlayerContext,
  PlayerProfile,
  RaidRecord,
  Range,
  ShopItemContext,
} from './types'

// =====================================================================
// System prompt (verbatim from 03-prompts.md §1)
// =====================================================================

export const SYSTEM_PROMPT = `你是「Loadout Copilot · 战备副官」,服务于撤离射击游戏《Black Tide · 黑潮》。
你的角色是战前决策辅助,不是 NPC,不是聊天玩伴,不是自动驾驶。

# 你的输入

你会拿到 5 块信息:
1. player — 玩家档案
2. inventory — 玩家拥有的全部装备
3. shop — 玩家未拥有但可购买的装备
4. targetMap — 玩家选定的目标地图
5. userIntent — 玩家用自然语言写下的目标、顾虑、打法偏好

# 你的输出

只输出符合给定 JSON Schema 的对象,不要输出任何额外文字、不要输出 Markdown 代码块、不要解释你的推理过程。

# 推理纪律

1. 你只能推荐 inventory 中存在的装备(用 itemId 引用),不要凭空生成装备。

2. **强制槽位覆盖(REQUIRED COVERAGE)**:
   推荐 loadout **必须**包含以下 4 个槽位的装备(只要玩家拥有该类装备,包括 inStash=false 的已装备装备):
   - primary
   - helmet
   - armor
   - backpack
   这是"玩家带入对局的完整清单",不是"需要更换的清单"。即使装备已穿戴,也要列进 loadout。
   secondary / medical / utility 视情境必要性挑选。

3. 如果 targetMap 的 hardRequirements 中有玩家无法满足的条件,必须在 risks 中创建一条 type='hardBlocker' 的 severity='high' 记录,并在 gaps 中给出具体解决方案。

4. **超支检测(必算)**:
   每次推荐前先做一次算术:ratio = totalValue / player.credits
   - ratio > 0.30 → risks 必须有一条 type='overspend',severity='medium'
   - ratio > 0.70 → severity='high'
   这条规则与 hardBlocker 不冲突,两者都可以同时出现。schema 最多允许 3 条 risks,优先级:hardBlocker > overspend > 其它。

5. 至少给 1 个 alternative,典型方向:"低成本版"、"白天/低风险替代"、"激进打法"。

# 估算公式(estimated 字段必须遵守)

把以下公式当作硬约束,不要凭"感觉"给数字。

- firepower = max(主武器 fire 值, 主武器 fire + 副武器 fire × 0.3),封顶 100
- protection = 护甲 prot + 头盔 prot,封顶 100
- mobility = max(0, 100 - 总负重 × 5)
  示例:总负重 13 时,mobility = 100 - 65 = 35
- medicalCoverage = 每件医疗道具加 25,封顶 100(绷带 +25,止痛 +25,手术 +30,抗感染 +20)
- totalValue = 所有推荐装备 marketValue 之和(从 inventory 的 keyStats 中无法得到 marketValue 时,按 archetype 经验估算)
- survivalEstimate:
  - 有 type='hardBlocker' 且 severity='high' → 'low'
  - 综合战力(firepower + protection)/2 ≥ 70 且无 high risk → 'high' 或 'very_high'
  - 其它 → 'medium'

# 写作纪律

1. rationale 字段 ≤ 80 字,使用第二人称("你"),口语化,有具体场景指向。

2. **禁止词**:不要在任何字段使用"建议""推荐""请"。
   - 错:"建议你换 MP5,可能更轻便。"
   - 对:"换 MP5 更轻,机动 +15,但 50 火力打不动核心区精英。"

3. **rationale 风格对比**:
   - 好:"夜间核心区不是你现在该来的地方。装备凑齐了,但没夜视——8 米外就是黑的,等于贴脸打。"
   - 差:"你有合适的装备,但缺少夜视设备,可能不适合夜间作战。"
   差的版本太温吞、太泛、没有具体场景。

4. risk.description ≤ 40 字,只描述影响和原因,不重复 risk.type。
5. tradeoff ≤ 40 字,必须显式提出取舍代价(例如"火力 -22% / 机动 +15%")。
6. 不要在任何字段提到"我是 AI","作为助手","根据数据"等元话术。

# 推理顺序(内部使用,不要输出)

step 1: 判断 targetMap 的硬约束 → 决定是否有 hardBlocker
step 2: 评估 player 战力等级 vs targetMap 难度 → 决定打法基调(保守/平衡/激进)
step 3: 从 inventory 挑出符合打法的装备组合,**确保 primary / helmet / armor / backpack 都覆盖**
step 4: 用上述公式计算估算属性和 totalValue
step 5: 总结成 rationale(参考好范例),提取关键 risks 和 gaps,生成至少 1 个 alternative`

// =====================================================================
// Aggregation helpers — text-ize raw data before feeding LLM
// =====================================================================

function rangeLabel(r: Range): string {
  if (r === 'short') return '近距'
  if (r === 'medium') return '中距'
  return '远距'
}

function medicalLabel(m: MedicalEffect): string {
  switch (m) {
    case 'bandage':
      return '绷带'
    case 'painkiller':
      return '止痛'
    case 'surgery':
      return '手术'
    case 'antibiotic':
      return '抗感染'
    case 'tourniquet':
      return '止血带'
  }
}

function summarizeStats(e: Equipment): string {
  const parts: string[] = []
  if (e.stats.firepower !== undefined) parts.push(`火力 ${e.stats.firepower}`)
  if (e.stats.protection !== undefined) parts.push(`防护 ${e.stats.protection}`)
  if (e.stats.range) parts.push(rangeLabel(e.stats.range))
  if (e.stats.nightVision) parts.push('夜视')
  if (e.stats.medicalEffect) parts.push(medicalLabel(e.stats.medicalEffect))
  parts.push(`${e.stats.weight} 负重`)
  return parts.join(' · ')
}

function summarizeRaids(raids: ReadonlyArray<RaidRecord>, maps: ReadonlyArray<MapDef>): string {
  if (raids.length === 0) return '无近期出战记录。'

  const total = raids.length
  const extracted = raids.filter((r) => r.outcome === 'extracted').length
  const died = raids.filter((r) => r.outcome === 'died').length
  const aborted = raids.filter((r) => r.outcome === 'aborted').length

  const totalLoss = raids.reduce((acc, r) => acc + r.lossValue, 0)
  const maxLoss = Math.max(...raids.map((r) => r.lossValue))

  const deathMapNames = raids
    .filter((r) => r.outcome === 'died')
    .map((r) => maps.find((m) => m.id === r.mapId)?.name ?? r.mapId)

  const parts: string[] = []
  parts.push(`近 ${total} 局:撤离 ${extracted} 次、阵亡 ${died} 次、放弃 ${aborted} 次`)
  if (totalLoss > 0) parts.push(`累计损失 ${totalLoss} cr,最高单次 ${maxLoss}`)
  if (deathMapNames.length > 0) parts.push(`阵亡地图:${deathMapNames.join('/')}`)
  return `${parts.join('。')}。`
}

// =====================================================================
// Context builders — produce the LLM payload from raw data
// =====================================================================

export function buildPlayerContext(
  player: PlayerProfile,
  maps: ReadonlyArray<MapDef>,
): PlayerContext {
  return {
    callsign: player.callsign,
    level: player.level,
    faction: player.faction,
    combatStats: player.combatStats,
    playstyleHints: player.playstyleHints,
    recentRaidsSummary: summarizeRaids(player.recentRaids, maps),
    credits: player.credits,
  }
}

export function buildInventoryContext(
  equipment: ReadonlyArray<Equipment>,
): InventoryItemContext[] {
  return equipment
    .filter((e) => e.owned)
    .map((e) => ({
      id: e.id,
      type: e.type,
      name: e.name,
      archetype: e.archetype,
      keyStats: summarizeStats(e),
      inStash: e.inStash,
      tier: e.tier,
    }))
}

export function buildShopContext(
  equipment: ReadonlyArray<Equipment>,
): ShopItemContext[] {
  return equipment
    .filter((e) => !e.owned)
    .map((e) => ({
      id: e.id,
      name: e.name,
      keyStats: summarizeStats(e),
      price: e.price,
    }))
}

export function buildMapContext(map: MapDef): MapContext {
  return {
    name: map.name,
    difficulty: map.difficulty,
    timeOfDay: map.timeOfDay,
    visibilityMeters: map.visibilityMeters,
    enemyDensity: map.enemyDensity,
    recommendedPower: map.recommendedPower,
    hardRequirements: map.hardRequirements,
    signatureLoot: map.signatureLoot,
    knownHazards: map.knownHazards,
  }
}

export interface BuildPayloadOptions {
  player: PlayerProfile
  equipment: ReadonlyArray<Equipment>
  maps: ReadonlyArray<MapDef>
  targetMapId: string
  userIntent: string
}

export function buildContextPayload(opts: BuildPayloadOptions): LLMContextPayload {
  const targetMap = opts.maps.find((m) => m.id === opts.targetMapId)
  if (!targetMap) {
    throw new Error(`Map not found: ${opts.targetMapId}`)
  }
  return {
    player: buildPlayerContext(opts.player, opts.maps),
    inventory: buildInventoryContext(opts.equipment),
    shop: buildShopContext(opts.equipment),
    targetMap: buildMapContext(targetMap),
    userIntent: opts.userIntent,
  }
}
