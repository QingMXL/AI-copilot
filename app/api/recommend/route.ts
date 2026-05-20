// Loadout recommendation endpoint — MOCK MODE.
// This implementation does NOT call OpenAI. It returns deterministic
// recommendations from lib/mock-responses.ts so the demo runs without
// any external API. See lib/mock-responses.ts for the response shape.

import { z } from 'zod'

import { buildMockRecommendation, mockDelay, MOCK_LATENCY } from '@/lib/mock-responses'
import type { LoadoutRecommendation } from '@/lib/types'

const RequestSchema = z.object({
  targetMapId: z.string().min(1).max(50),
  userIntent: z.string().min(1).max(2000),
})

interface RecommendError {
  error: string
}

export async function POST(request: Request): Promise<Response> {
  let raw: unknown
  try {
    raw = await request.json()
  } catch {
    const body: RecommendError = { error: 'Invalid JSON' }
    return Response.json(body, { status: 400 })
  }

  const parsed = RequestSchema.safeParse(raw)
  if (!parsed.success) {
    const body: RecommendError = {
      error: `Invalid request shape: ${parsed.error.message}`,
    }
    return Response.json(body, { status: 400 })
  }

  // Simulate AI latency
  await mockDelay(MOCK_LATENCY.recommend)

  const body: LoadoutRecommendation = buildMockRecommendation({
    targetMapId: parsed.data.targetMapId,
    userIntent: parsed.data.userIntent,
  })
  return Response.json(body)
}
