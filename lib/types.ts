// Loadout Copilot · Shared types
// Source of truth: ../../02-data-models.md §2

// ===== Player =====

export type Faction = 'Drifters' | 'Syndicate' | 'Remnant'

export type RaidOutcome = 'extracted' | 'died' | 'aborted'

export interface RaidRecord {
  mapId: string
  outcome: RaidOutcome
  lootValue: number
  lossValue: number
  durationMin: number
  date: string // ISO 8601 UTC
}

export interface PlayerProfile {
  id: string
  callsign: string
  level: number
  faction: Faction
  combatStats: {
    accuracy: number
    aggression: number
    survivalScore: number
    avgRaidDurationMin: number
  }
  playstyleHints: string[]
  recentRaids: RaidRecord[]
  credits: number
}

// ===== Equipment =====

export type EquipSlot =
  | 'primary'
  | 'secondary'
  | 'helmet'
  | 'armor'
  | 'medical'
  | 'utility'
  | 'backpack'

export type Range = 'short' | 'medium' | 'long'

export type MedicalEffect =
  | 'bandage'
  | 'painkiller'
  | 'surgery'
  | 'antibiotic'
  | 'tourniquet'

export interface EquipmentStats {
  firepower?: number
  protection?: number
  weight: number
  slotSize: [number, number]
  range?: Range
  nightVision?: boolean
  medicalEffect?: MedicalEffect
}

export interface Equipment {
  id: string
  type: EquipSlot
  name: string
  archetype: string
  stats: EquipmentStats
  price: number
  marketValue: number
  tier: 1 | 2 | 3 | 4
  owned: boolean
  inStash: boolean
}

// ===== Map =====

export type Zone = 'coast' | 'inner' | 'core'
export type Difficulty = 'low' | 'medium' | 'high' | 'extreme'
export type TimeOfDay = 'day' | 'dusk' | 'night'
export type EnemyDensity = 'sparse' | 'moderate' | 'dense'

export interface HardRequirement {
  type: 'nightVision' | 'gasMask' | 'minLevel' | 'minPower'
  description: string
  threshold?: number
}

export interface MapDef {
  id: string
  name: string
  zone: Zone
  difficulty: Difficulty
  recommendedPower: number
  timeOfDay: TimeOfDay
  visibilityMeters: number
  enemyDensity: EnemyDensity
  extractionPoints: number
  signatureLoot: string[]
  hardRequirements: HardRequirement[]
  knownHazards: string[]
}

// ===== AI Output =====

export type RiskSeverity = 'low' | 'medium' | 'high'

export type RiskType =
  | 'firepower'
  | 'medical'
  | 'mobility'
  | 'nightOps'
  | 'hardBlocker'
  | 'overspend'

export type SurvivalEstimate = 'low' | 'medium' | 'high' | 'very_high'

export interface RecommendedItem {
  slot: EquipSlot
  itemId: string
  note: string | null
}

export interface Risk {
  type: RiskType
  severity: RiskSeverity
  description: string
}

export interface Gap {
  missing: string
  suggestion: string
  costEstimate: number | null
}

export interface Alternative {
  label: string
  tradeoff: string
  loadout: RecommendedItem[]
}

export interface LoadoutEstimate {
  firepower: number
  protection: number
  mobility: number
  medicalCoverage: number
  totalValue: number
  survivalEstimate: SurvivalEstimate
}

export interface LoadoutRecommendation {
  loadout: RecommendedItem[]
  rationale: string
  risks: Risk[]
  gaps: Gap[]
  alternatives: Alternative[]
  estimated: LoadoutEstimate
}

// ===== LLM Context Payload =====

export interface InventoryItemContext {
  id: string
  type: EquipSlot
  name: string
  archetype: string
  keyStats: string
  inStash: boolean
  tier: number
}

export interface ShopItemContext {
  id: string
  name: string
  keyStats: string
  price: number
}

export interface PlayerContext {
  callsign: string
  level: number
  faction: Faction
  combatStats: PlayerProfile['combatStats']
  playstyleHints: string[]
  recentRaidsSummary: string
  credits: number
}

export interface MapContext {
  name: string
  difficulty: Difficulty
  timeOfDay: TimeOfDay
  visibilityMeters: number
  enemyDensity: EnemyDensity
  recommendedPower: number
  hardRequirements: HardRequirement[]
  signatureLoot: string[]
  knownHazards: string[]
}

export interface LLMContextPayload {
  player: PlayerContext
  inventory: InventoryItemContext[]
  shop: ShopItemContext[]
  targetMap: MapContext
  userIntent: string
}
