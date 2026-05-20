// Loadout Copilot · Synthetic mock data (Black Tide universe)
// Source of truth: ../../02-data-models.md §3
// All values are fictional. No real player or production data.

import type { Equipment, MapDef, PlayerProfile } from './types'

export const mockPlayer: PlayerProfile = {
  id: 'p_001',
  callsign: 'Cassia-07',
  level: 12,
  faction: 'Drifters',
  combatStats: {
    accuracy: 38,
    aggression: 25,
    survivalScore: 42,
    avgRaidDurationMin: 23,
  },
  playstyleHints: ['新手', '怕死', '想试核心区'],
  recentRaids: [
    { mapId: 'm_abandoned_docks', outcome: 'extracted', lootValue: 1800, lossValue: 0,    durationMin: 18, date: '2026-05-15T19:20:00Z' },
    { mapId: 'm_abandoned_docks', outcome: 'died',      lootValue: 0,    lossValue: 2400, durationMin: 12, date: '2026-05-14T20:05:00Z' },
    { mapId: 'm_coastal_ruins',   outcome: 'extracted', lootValue: 950,  lossValue: 0,    durationMin: 26, date: '2026-05-13T19:00:00Z' },
    { mapId: 'm_coastal_ruins',   outcome: 'aborted',   lootValue: 0,    lossValue: 0,    durationMin: 4,  date: '2026-05-12T20:14:00Z' },
    { mapId: 'm_abandoned_docks', outcome: 'died',      lootValue: 800,  lossValue: 3100, durationMin: 22, date: '2026-05-11T19:45:00Z' },
  ],
  credits: 12_400,
}

export const mockEquipment: Equipment[] = [
  // ===== 主武器 =====
  {
    id: 'e_akm',
    type: 'primary',
    name: 'AKM-74 战术步枪',
    archetype: '突击步枪',
    stats: { firepower: 72, weight: 4.2, slotSize: [2, 5], range: 'medium' },
    price: 3200, marketValue: 2800, tier: 2,
    owned: true, inStash: true,
  },
  {
    id: 'e_mp5',
    type: 'primary',
    name: 'MP5-K 冲锋枪',
    archetype: '冲锋枪',
    stats: { firepower: 50, weight: 2.4, slotSize: [2, 3], range: 'short' },
    price: 1800, marketValue: 1500, tier: 2,
    owned: true, inStash: true,
  },
  {
    id: 'e_dmr',
    type: 'primary',
    name: 'SR-25 精确射手步枪',
    archetype: '精确射手步枪',
    stats: { firepower: 85, weight: 5.1, slotSize: [2, 6], range: 'long' },
    price: 6500, marketValue: 5800, tier: 3,
    owned: false, inStash: false,
  },

  // ===== 副武器 =====
  {
    id: 'e_glock',
    type: 'secondary',
    name: 'Glock-17 手枪',
    archetype: '手枪',
    stats: { firepower: 32, weight: 0.9, slotSize: [1, 2], range: 'short' },
    price: 420, marketValue: 300, tier: 1,
    owned: true, inStash: true,
  },

  // ===== 头盔 / 护甲 =====
  {
    id: 'e_helmet_lvl3',
    type: 'helmet',
    name: 'PASGT-III 战术头盔',
    archetype: '中型头盔',
    stats: { protection: 55, weight: 1.4, slotSize: [2, 2] },
    price: 2100, marketValue: 1800, tier: 2,
    owned: true, inStash: false,
  },
  {
    id: 'e_armor_lvl4',
    type: 'armor',
    name: 'Trooper-IV 复合护甲',
    archetype: '重型护甲',
    stats: { protection: 78, weight: 6.8, slotSize: [3, 4] },
    price: 5400, marketValue: 4900, tier: 3,
    owned: true, inStash: true,
  },

  // ===== 医疗 =====
  {
    id: 'e_bandage',
    type: 'medical',
    name: '军用绷带',
    archetype: '绷带',
    stats: { weight: 0.1, slotSize: [1, 1], medicalEffect: 'bandage' },
    price: 80, marketValue: 60, tier: 1,
    owned: true, inStash: true,
  },
  {
    id: 'e_painkiller',
    type: 'medical',
    name: '吗啡注射器',
    archetype: '止痛剂',
    stats: { weight: 0.15, slotSize: [1, 1], medicalEffect: 'painkiller' },
    price: 220, marketValue: 180, tier: 1,
    owned: true, inStash: true,
  },

  // ===== 战术道具 =====
  {
    id: 'e_flashlight',
    type: 'utility',
    name: '战术手电',
    archetype: '手电',
    stats: { weight: 0.3, slotSize: [1, 1], nightVision: false },
    price: 150, marketValue: 100, tier: 1,
    owned: true, inStash: true,
  },
  {
    id: 'e_nvg',
    type: 'utility',
    name: 'GPNVG-18 四目夜视仪',
    archetype: '夜视仪',
    stats: { weight: 0.7, slotSize: [1, 2], nightVision: true },
    price: 8500, marketValue: 7800, tier: 4,
    owned: false, inStash: false,
  },
  {
    id: 'e_flare',
    type: 'utility',
    name: '信号弹 × 3',
    archetype: '信号弹',
    stats: { weight: 0.5, slotSize: [1, 1] },
    price: 240, marketValue: 200, tier: 1,
    owned: true, inStash: true,
  },

  // ===== 背包 =====
  {
    id: 'e_backpack_mid',
    type: 'backpack',
    name: '突击背包(8×6)',
    archetype: '中型背包',
    stats: { weight: 1.8, slotSize: [8, 6] },
    price: 1600, marketValue: 1400, tier: 2,
    owned: true, inStash: false,
  },
]

export const mockMaps: MapDef[] = [
  {
    id: 'm_abandoned_docks',
    name: '废弃船坞',
    zone: 'coast',
    difficulty: 'low',
    recommendedPower: 4_000,
    timeOfDay: 'day',
    visibilityMeters: 300,
    enemyDensity: 'sparse',
    extractionPoints: 4,
    signatureLoot: ['canned_food', 'basic_meds', 'low_tier_ammo'],
    hardRequirements: [],
    knownHazards: ['散弹陷阱', '偶发 AI 巡逻队'],
  },
  {
    id: 'm_coastal_ruins',
    name: '海岸废墟',
    zone: 'inner',
    difficulty: 'medium',
    recommendedPower: 8_500,
    timeOfDay: 'dusk',
    visibilityMeters: 80,
    enemyDensity: 'moderate',
    extractionPoints: 3,
    signatureLoot: ['salvage_metal', 'medkit', 'mid_tier_ammo'],
    hardRequirements: [],
    knownHazards: ['坍塌建筑', '中型巡逻队', '偶发玩家遭遇'],
  },
  {
    id: 'm_core_blacksite',
    name: '核心污染区·黑站',
    zone: 'core',
    difficulty: 'extreme',
    recommendedPower: 16_000,
    timeOfDay: 'night',
    visibilityMeters: 8,
    enemyDensity: 'dense',
    extractionPoints: 2,
    signatureLoot: ['titanium', 'encrypted_data', 'rare_optics'],
    hardRequirements: [
      { type: 'nightVision', description: '夜间能见度<10m,需夜视设备' },
      { type: 'minLevel', description: '需账号等级 ≥ 10', threshold: 10 },
    ],
    knownHazards: ['辐射区(每分钟掉血)', '精英巡逻队', '玩家高频遭遇'],
  },
]
