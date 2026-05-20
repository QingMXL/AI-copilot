/**
 * Prebuild TTS narration MP3s for the Auto Demo.
 *
 *   npm run prebuild:tts
 *
 * Writes to public/demo-audio/<scene-id>.mp3 + manifest.json.
 * Requires OPENAI_API_KEY in .env.local (loaded via tsx --env-file).
 * Picks up HTTPS_PROXY for proxy environments (Clash / V2Ray).
 */

import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { ProxyAgent, setGlobalDispatcher } from 'undici'

import { SCENES, SPEED, VOICE } from '../lib/demo-scenes'

const OUT_DIR = path.join(process.cwd(), 'public', 'demo-audio')
const MODEL = 'tts-1'

interface TtsResult {
  ok: boolean
  bytes: number
  error?: string
}

async function generateOne(
  text: string,
  voice: string,
  speed: number,
  outPath: string,
): Promise<TtsResult> {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) return { ok: false, bytes: 0, error: 'OPENAI_API_KEY missing' }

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
    return {
      ok: false,
      bytes: 0,
      error: `OpenAI ${res.status}: ${errText.slice(0, 200)}`,
    }
  }
  const buf = Buffer.from(await res.arrayBuffer())
  await writeFile(outPath, buf)
  return { ok: true, bytes: buf.length }
}

async function main(): Promise<void> {
  const proxyUrl = process.env.HTTPS_PROXY ?? process.env.https_proxy
  if (proxyUrl) {
    setGlobalDispatcher(new ProxyAgent(proxyUrl))
    console.log(`[proxy] using ${proxyUrl}`)
  }

  await mkdir(OUT_DIR, { recursive: true })

  console.log(`Generating TTS for ${SCENES.length} scenes`)
  console.log(`  voice: ${VOICE}   speed: ${SPEED}   model: ${MODEL}`)
  console.log(`  out:   ${OUT_DIR}\n`)

  let succeed = 0
  let failed = 0
  let totalBytes = 0
  const start = Date.now()

  for (let i = 0; i < SCENES.length; i++) {
    const scene = SCENES[i]
    const outPath = path.join(OUT_DIR, `${scene.id}.mp3`)

    const idx = String(i + 1).padStart(2, '0')
    const total = String(SCENES.length).padStart(2, '0')
    process.stdout.write(`  [${idx}/${total}] ${scene.id.padEnd(22)} `)

    const result = await generateOne(scene.narration, VOICE, SPEED, outPath)
    if (result.ok) {
      console.log(`✓ ${(result.bytes / 1024).toFixed(1)}KB`)
      succeed++
      totalBytes += result.bytes
    } else {
      console.log(`✗ ${result.error}`)
      failed++
    }
  }

  const manifest = {
    voice: VOICE,
    speed: SPEED,
    model: MODEL,
    generatedAt: new Date().toISOString(),
    scenes: SCENES.map((s) => ({ id: s.id, file: `${s.id}.mp3` })),
  }
  await writeFile(
    path.join(OUT_DIR, 'manifest.json'),
    `${JSON.stringify(manifest, null, 2)}\n`,
  )

  const elapsed = ((Date.now() - start) / 1000).toFixed(1)
  console.log(
    `\nDone: ${succeed}/${SCENES.length} ok, ${failed} failed, total ${(totalBytes / 1024).toFixed(1)}KB in ${elapsed}s`,
  )
  if (failed > 0) process.exitCode = 1
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
