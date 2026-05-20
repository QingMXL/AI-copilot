// Companion free-form Q&A endpoint — MOCK MODE.
// Returns pattern-matched canned answers; see lib/mock-responses.ts.

import { z } from 'zod'

import { buildMockChatReply, mockDelay, MOCK_LATENCY } from '@/lib/mock-responses'

const RequestSchema = z.object({
  message: z.string().min(1).max(2000),
})

interface ChatSuccess {
  text: string
}

interface ChatError {
  error: string
}

export async function POST(request: Request): Promise<Response> {
  let raw: unknown
  try {
    raw = await request.json()
  } catch {
    const body: ChatError = { error: 'Invalid JSON' }
    return Response.json(body, { status: 400 })
  }

  const parsed = RequestSchema.safeParse(raw)
  if (!parsed.success) {
    const body: ChatError = { error: 'Invalid request shape' }
    return Response.json(body, { status: 400 })
  }

  await mockDelay(MOCK_LATENCY.chat)

  const body: ChatSuccess = { text: buildMockChatReply(parsed.data.message) }
  return Response.json(body)
}
