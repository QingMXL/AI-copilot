// Cost-of-swap analysis endpoint — MOCK MODE.
// No OpenAI call. See lib/mock-responses.ts.

import { z } from 'zod'

import type { CostAnalysis } from '@/lib/cost'
import { buildMockCost, mockDelay, MOCK_LATENCY } from '@/lib/mock-responses'

const SLOT_VALUES = [
  'primary', 'secondary', 'helmet', 'armor', 'medical', 'utility', 'backpack',
] as const

const RequestSchema = z.object({
  targetMapId: z.string().min(1).max(50),
  userIntent: z.string().min(1).max(2000),
  baselineLoadout: z
    .array(
      z.object({
        slot: z.enum(SLOT_VALUES),
        itemId: z.string().min(1).max(50),
      }),
    )
    .min(1)
    .max(20),
  swap: z.object({
    slot: z.enum(SLOT_VALUES),
    fromItemId: z.string().min(1).max(50),
    toItemId: z.string().min(1).max(50),
  }),
})

interface CostError {
  error: string
}

export async function POST(request: Request): Promise<Response> {
  let raw: unknown
  try {
    raw = await request.json()
  } catch {
    const body: CostError = { error: 'Invalid JSON' }
    return Response.json(body, { status: 400 })
  }

  const parsed = RequestSchema.safeParse(raw)
  if (!parsed.success) {
    const body: CostError = {
      error: `Invalid request shape: ${parsed.error.message}`,
    }
    return Response.json(body, { status: 400 })
  }

  await mockDelay(MOCK_LATENCY.cost)

  const body: CostAnalysis = buildMockCost({
    targetMapId: parsed.data.targetMapId,
    userIntent: parsed.data.userIntent,
    slot: parsed.data.swap.slot,
    fromItemId: parsed.data.swap.fromItemId,
    toItemId: parsed.data.swap.toItemId,
  })
  return Response.json(body)
}
