import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import path from 'node:path'

import { z } from 'zod'

const RequestSchema = z.object({
  text: z.string().min(1).max(4000),
  voice: z
    .enum(['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer'])
    .default('nova'),
  speed: z.number().min(0.25).max(4.0).default(1.0),
})

const MODEL = 'tts-1'
const CACHE_DIR = path.join(process.cwd(), '.tts-cache')

interface TtsError {
  error: string
}

function cacheKey(text: string, voice: string, speed: number): string {
  const h = createHash('sha256')
  h.update(`${MODEL}|${voice}|${speed}|${text}`)
  return h.digest('hex')
}

async function ensureCacheDir(): Promise<void> {
  if (!existsSync(CACHE_DIR)) {
    await mkdir(CACHE_DIR, { recursive: true })
  }
}

async function readCache(key: string): Promise<Buffer | null> {
  const p = path.join(CACHE_DIR, `${key}.mp3`)
  if (!existsSync(p)) return null
  return readFile(p)
}

async function writeCache(key: string, data: Buffer): Promise<void> {
  await ensureCacheDir()
  const p = path.join(CACHE_DIR, `${key}.mp3`)
  await writeFile(p, data)
}

async function callOpenAITts(
  text: string,
  voice: string,
  speed: number,
): Promise<Buffer> {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) throw new Error('OPENAI_API_KEY not configured')

  const res = await fetch('https://api.openai.com/v1/audio/speech', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: MODEL,
      voice,
      input: text,
      speed,
      response_format: 'mp3',
    }),
  })
  if (!res.ok) {
    const errText = await res.text()
    throw new Error(`OpenAI TTS ${res.status}: ${errText.slice(0, 200)}`)
  }
  const arr = await res.arrayBuffer()
  return Buffer.from(arr)
}

export async function POST(request: Request): Promise<Response> {
  let raw: unknown
  try {
    raw = await request.json()
  } catch {
    const body: TtsError = { error: 'Invalid JSON' }
    return Response.json(body, { status: 400 })
  }

  const parsed = RequestSchema.safeParse(raw)
  if (!parsed.success) {
    const body: TtsError = { error: `Invalid request: ${parsed.error.message}` }
    return Response.json(body, { status: 400 })
  }

  const { text, voice, speed } = parsed.data
  const key = cacheKey(text, voice, speed)

  let mp3 = await readCache(key)
  if (!mp3) {
    try {
      mp3 = await callOpenAITts(text, voice, speed)
      await writeCache(key, mp3)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'TTS call failed'
      const body: TtsError = { error: message }
      return Response.json(body, { status: 502 })
    }
  }

  return new Response(new Uint8Array(mp3), {
    status: 200,
    headers: {
      'Content-Type': 'audio/mpeg',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Demo-Cache-Key': key,
    },
  })
}
