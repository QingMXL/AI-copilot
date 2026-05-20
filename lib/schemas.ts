// Loadout Copilot · Runtime Zod schemas for LLM output validation
// Source of truth: ../../03-prompts.md §3

import { z } from 'zod'

export const RecommendedItemSchema = z.object({
  slot: z.enum(['primary', 'secondary', 'helmet', 'armor', 'medical', 'utility', 'backpack']),
  itemId: z.string(),
  // OpenAI strict structured outputs require every property to be required.
  // Express "may be absent" via nullable instead of optional.
  note: z.string().nullable(),
})

export const RiskSchema = z.object({
  type: z.enum(['firepower', 'medical', 'mobility', 'nightOps', 'hardBlocker', 'overspend']),
  severity: z.enum(['low', 'medium', 'high']),
  description: z.string().max(60),
})

export const GapSchema = z.object({
  missing: z.string(),
  suggestion: z.string(),
  costEstimate: z.number().nullable(),
})

export const AlternativeSchema = z.object({
  label: z.string(),
  tradeoff: z.string().max(60),
  loadout: z.array(RecommendedItemSchema),
})

export const LoadoutEstimateSchema = z.object({
  firepower: z.number().min(0).max(100),
  protection: z.number().min(0).max(100),
  mobility: z.number().min(0).max(100),
  medicalCoverage: z.number().min(0).max(100),
  totalValue: z.number(),
  survivalEstimate: z.enum(['low', 'medium', 'high', 'very_high']),
})

export const LoadoutRecommendationSchema = z.object({
  loadout: z.array(RecommendedItemSchema),
  rationale: z.string().max(120),
  risks: z.array(RiskSchema).min(1).max(3),
  gaps: z.array(GapSchema).max(3),
  alternatives: z.array(AlternativeSchema).min(1).max(2),
  estimated: LoadoutEstimateSchema,
})

export type LoadoutRecommendationInferred = z.infer<typeof LoadoutRecommendationSchema>
