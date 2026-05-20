'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import { HowItWorks } from './HowItWorks'
import {
  SCENES,
  SPEED,
  VOICE,
  type DemoAction,
  type DemoScene,
  type DemoWait,
  type DemoZone,
} from '@/lib/demo-scenes'
import { CompanionVisor } from '@/lib/icons'

// =====================================================================
// Types
// =====================================================================

type Phase = 'idle' | 'preparing' | 'playing' | 'paused' | 'done' | 'error'

export interface DemoControllerProps {
  setIntent: (text: string) => void
  resetState: () => void
}

interface PreparedAudio {
  url: string
  duration: number | null
}

// =====================================================================
// Helpers
// =====================================================================

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}

function findEl(selector: string): HTMLElement | null {
  const el = document.querySelector(selector)
  return el instanceof HTMLElement ? el : null
}

function isPresent(marker: string): boolean {
  return Boolean(document.querySelector(`[data-demo-marker="${marker}"]`))
}

function isZonePresent(zone: string): boolean {
  return Boolean(document.querySelector(`[data-demo-zone="${zone}"]`))
}

// =====================================================================
// Main component
// =====================================================================

export function DemoController({ setIntent, resetState }: DemoControllerProps) {
  const [phase, setPhase] = useState<Phase>('idle')
  const [sceneIndex, setSceneIndex] = useState(0)
  const [prepProgress, setPrepProgress] = useState({ done: 0, total: SCENES.length })
  const [highlight, setHighlight] = useState<DemoZone | null>(null)
  const [muted, setMuted] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [howItWorksOpen, setHowItWorksOpen] = useState(false)

  // Splash on first page load — prominent CTA to start demo
  const [splashVisible, setSplashVisible] = useState(true)
  // Minimized state for the playing panel — collapses to a thin edge pill
  const [minimized, setMinimized] = useState(false)

  const audioRef = useRef<HTMLAudioElement | null>(null)
  const audiosRef = useRef<Map<string, PreparedAudio>>(new Map())
  const cancelledRef = useRef(false)
  const pausedRef = useRef(false)
  const skipResolverRef = useRef<(() => void) | null>(null)
  const wasPlayingWhenHowItWorksOpenedRef = useRef(false)

  // -------------------------------------------------------------------
  // Audio preload
  // -------------------------------------------------------------------

  const preloadAudio = useCallback(async (): Promise<boolean> => {
    setPrepProgress({ done: 0, total: SCENES.length })
    audiosRef.current = new Map()

    const tasks = SCENES.map(async (scene) => {
      let blob: Blob | null = null

      // 1. Try prebuilt MP3 (public/demo-audio/<id>.mp3)
      try {
        const prebuilt = await fetch(`/demo-audio/${scene.id}.mp3`, {
          cache: 'force-cache',
        })
        if (prebuilt.ok) {
          const ct = prebuilt.headers.get('content-type') ?? ''
          if (ct.startsWith('audio/')) {
            blob = await prebuilt.blob()
          }
        }
      } catch {
        // ignore, fall back below
      }

      // 2. Fallback to runtime /api/tts (with disk cache server-side)
      if (!blob) {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: scene.narration, voice: VOICE, speed: SPEED }),
        })
        if (!res.ok) {
          const err = (await res.json().catch(() => null)) as { error?: string } | null
          throw new Error(err?.error ?? `TTS ${res.status}`)
        }
        blob = await res.blob()
      }

      const url = URL.createObjectURL(blob)
      audiosRef.current.set(scene.id, { url, duration: null })
      setPrepProgress((p) => ({ ...p, done: p.done + 1 }))
    })

    try {
      await Promise.all(tasks)
      return true
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'TTS preload failed'
      setErrorMsg(message)
      return false
    }
  }, [])

  // -------------------------------------------------------------------
  // Audio playback (pausable, skippable)
  // -------------------------------------------------------------------

  const playSceneAudio = useCallback((sceneId: string, narration: string): Promise<void> => {
    return new Promise<void>((resolve) => {
      const audio = audioRef.current
      const prepared = audiosRef.current.get(sceneId)

      if (!audio || !prepared) {
        const ms = Math.max(1500, narration.length * 110)
        const t = setTimeout(resolve, ms)
        skipResolverRef.current = () => {
          clearTimeout(t)
          skipResolverRef.current = null
          resolve()
        }
        return
      }

      const cleanup = () => {
        audio.onended = null
        audio.onerror = null
        skipResolverRef.current = null
      }
      audio.onended = () => {
        cleanup()
        resolve()
      }
      audio.onerror = () => {
        cleanup()
        resolve()
      }
      skipResolverRef.current = () => {
        audio.pause()
        cleanup()
        resolve()
      }

      audio.src = prepared.url
      audio.muted = muted
      audio.play().catch(() => {
        cleanup()
        resolve()
      })
    })
  }, [muted])

  // -------------------------------------------------------------------
  // Wait for app-state conditions
  // -------------------------------------------------------------------

  const waitForCondition = useCallback(async (w: DemoWait): Promise<void> => {
    const TIMEOUT_MS = 60_000
    const INTERVAL = 200
    const maxAttempts = Math.floor(TIMEOUT_MS / INTERVAL)
    for (let i = 0; i < maxAttempts; i++) {
      if (cancelledRef.current) return
      let ok = false
      switch (w) {
        case 'recommendation':
          ok = isPresent('recommendation-loaded')
          break
        case 'cost-verdict':
          ok = isPresent('cost-verdict')
          break
        case 'modal':
          ok = isPresent('modal')
          break
        case 'gone-modal':
          ok = !isPresent('modal')
          break
        case 'gone-adjust':
          ok = !isZonePresent('adjust')
          break
      }
      if (ok) return
      await sleep(INTERVAL)
    }
  }, [])

  // -------------------------------------------------------------------
  // Action dispatch
  // -------------------------------------------------------------------

  const executeAction = useCallback(async (action: DemoAction): Promise<void> => {
    switch (action.type) {
      case 'none':
        return
      case 'select-map': {
        findEl(`[data-demo-target="map-${action.mapId}"]`)?.click()
        return
      }
      case 'type-intent': {
        setIntent(action.text)
        await new Promise((r) => requestAnimationFrame(r))
        await new Promise((r) => requestAnimationFrame(r))
        return
      }
      case 'send': {
        findEl('[data-demo-target="send"]')?.click()
        return
      }
      case 'click-chip': {
        const chip = document.querySelector(`[data-demo-target="chip-${action.slot}"]`)
        if (chip instanceof HTMLElement) chip.click()
        return
      }
      case 'pick-alternative': {
        findEl(`[data-demo-target="alt-${action.itemId}"]`)?.click()
        return
      }
      case 'cancel-adjust': {
        findEl('[data-demo-target="adjust-close"]')?.click()
        return
      }
      case 'click-adopt': {
        findEl('[data-demo-target="adopt"]')?.click()
        return
      }
      case 'cancel-modal': {
        findEl('[data-demo-target="modal-cancel"]')?.click()
        return
      }
    }
  }, [setIntent])

  // -------------------------------------------------------------------
  // Main loop
  // -------------------------------------------------------------------

  const runDemo = useCallback(async (): Promise<void> => {
    setPhase('playing')
    for (let i = 0; i < SCENES.length; i++) {
      if (cancelledRef.current) return

      const scene: DemoScene = SCENES[i]
      setSceneIndex(i)
      setHighlight(scene.highlight ?? null)

      if (scene.action) {
        await executeAction(scene.action)
      }

      // Tiny gap to let React flush state before audio starts; previously 250ms
      // which created an audible stutter between scenes.
      await sleep(60)
      if (cancelledRef.current) return

      // Emit scene-start marker for screen recorders (Playwright captures via console)
      // eslint-disable-next-line no-console
      console.log(`[DEMO_SCENE] start ${i} ${scene.id} ${Date.now()}`)
      await playSceneAudio(scene.id, scene.narration)
      // eslint-disable-next-line no-console
      console.log(`[DEMO_SCENE] end ${i} ${scene.id} ${Date.now()}`)
      if (cancelledRef.current) return

      if (scene.waitFor) {
        for (const w of scene.waitFor) {
          await waitForCondition(w)
          if (cancelledRef.current) return
        }
      }

      // dwellMs is per-scene visual settle time after audio + state changes.
      // Cap it to keep momentum — long dwells make playback feel sluggish.
      if (scene.dwellMs) await sleep(Math.min(scene.dwellMs, 250))
    }
    if (!cancelledRef.current) {
      setHighlight(null)
      setPhase('done')
    }
  }, [executeAction, playSceneAudio, waitForCondition])

  // -------------------------------------------------------------------
  // Lifecycle
  // -------------------------------------------------------------------

  const cleanupAudioObjectUrls = useCallback(() => {
    for (const a of audiosRef.current.values()) {
      try {
        URL.revokeObjectURL(a.url)
      } catch {
        // ignore
      }
    }
    audiosRef.current = new Map()
  }, [])

  useEffect(() => {
    return () => {
      cleanupAudioObjectUrls()
    }
  }, [cleanupAudioObjectUrls])

  // -------------------------------------------------------------------
  // Controls
  // -------------------------------------------------------------------

  const start = useCallback(async () => {
    cancelledRef.current = false
    pausedRef.current = false
    setErrorMsg('')
    setSceneIndex(0)
    setHighlight(null)

    resetState()
    setPhase('preparing')
    const ok = await preloadAudio()
    if (!ok) {
      setPhase('error')
      return
    }
    if (cancelledRef.current) {
      setPhase('idle')
      return
    }
    await runDemo()
  }, [preloadAudio, resetState, runDemo])

  const pause = useCallback(() => {
    pausedRef.current = true
    audioRef.current?.pause()
    setPhase('paused')
  }, [])

  const resume = useCallback(() => {
    pausedRef.current = false
    audioRef.current?.play().catch(() => undefined)
    setPhase('playing')
  }, [])

  const skipScene = useCallback(() => {
    skipResolverRef.current?.()
  }, [])

  const close = useCallback(() => {
    cancelledRef.current = true
    audioRef.current?.pause()
    skipResolverRef.current?.()
    pausedRef.current = false
    setPhase('idle')
    setHighlight(null)
    setSceneIndex(0)
    setErrorMsg('')
  }, [])

  const toggleMute = useCallback(() => {
    setMuted((m) => {
      const next = !m
      if (audioRef.current) audioRef.current.muted = next
      return next
    })
  }, [])

  const restart = useCallback(() => {
    cleanupAudioObjectUrls()
    void start()
  }, [cleanupAudioObjectUrls, start])

  const openHowItWorks = useCallback(() => {
    if (phase === 'playing') {
      wasPlayingWhenHowItWorksOpenedRef.current = true
      pause()
    } else {
      wasPlayingWhenHowItWorksOpenedRef.current = false
    }
    setHowItWorksOpen(true)
  }, [phase, pause])

  const closeHowItWorks = useCallback(() => {
    setHowItWorksOpen(false)
    if (wasPlayingWhenHowItWorksOpenedRef.current) {
      wasPlayingWhenHowItWorksOpenedRef.current = false
      resume()
    }
  }, [resume])

  // -------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------

  const isIdle = phase === 'idle'
  const isPreparing = phase === 'preparing'
  const isPlaying = phase === 'playing'
  const isPaused = phase === 'paused'
  const isDone = phase === 'done'
  const isError = phase === 'error'

  const totalScenes = SCENES.length
  const counterDisplay = isPreparing
    ? `${prepProgress.done}/${prepProgress.total}`
    : `${sceneIndex + 1}/${totalScenes}`
  const phaseLabel = isPreparing
    ? 'PREPARING'
    : isPlaying
      ? 'PLAYING'
      : isPaused
        ? 'PAUSED'
        : isDone
          ? 'DONE'
          : isError
            ? 'ERROR'
            : ''

  const currentScene = isPlaying || isPaused ? SCENES[sceneIndex] : null

  return (
    <>
      <audio ref={audioRef} preload="auto" />
      <HighlightOverlay zone={highlight} />

      {/* === Splash on first load — prominent demo launch === */}
      {splashVisible && isIdle ? (
        <SplashOverlay
          onStart={() => {
            setSplashVisible(false)
            setMinimized(false)
            void start()
          }}
          onSkip={() => setSplashVisible(false)}
        />
      ) : null}

      {/* === Idle: floating launcher card (after splash dismissed) === */}
      {!splashVisible && isIdle ? (
        <div className="fixed bottom-24 left-6 z-50 flex flex-col gap-2 items-start">
          <button
            onClick={() => void start()}
            className="group flex items-center gap-3 panel-hi border border-[#B89EFF]/60 bg-gradient-to-br from-[#1F1B3A] to-[#16172A] px-5 py-3 text-[14px] tracking-[0.16em] text-[#E8DFFF] hover:border-[#B89EFF] transition-all shadow-[0_0_30px_rgba(157,124,255,0.30)]"
          >
            <span className="text-[#B89EFF] text-[18px] group-hover:scale-110 transition-transform">▶</span>
            <span className="font-medium">语音演示</span>
            <span className="text-[10px] tracking-[0.20em] text-[#A99BD0] border-l border-[#9D7CFF]/40 pl-3">
              ~3 分钟
            </span>
          </button>
          <button
            onClick={openHowItWorks}
            className="px-3.5 py-1.5 text-[11px] tracking-[0.18em] text-[#A99BD0] hover:text-[#E8DFFF] border border-[#9D7CFF]/30 hover:border-[#B89EFF]/60 bg-[#16172A]/80 transition-colors"
          >
            ⓘ 怎么运作
          </button>
        </div>
      ) : null}

      {/* === Active demo: large playback card (or minimized edge pill) === */}
      {!isIdle ? (
        minimized ? (
          <button
            onClick={() => setMinimized(false)}
            className="fixed left-0 z-50 panel-hi border border-l-0 border-[#B89EFF]/70 bg-[#16172A]/95 px-3 py-3 text-[#E8DFFF] hover:bg-[#1F1B3A] transition-colors flex flex-col items-center gap-2 shadow-[0_0_24px_rgba(157,124,255,0.30)]"
            style={{ bottom: 120 }}
            title="展开演示控制台"
          >
            <span className="text-[#B89EFF] text-[18px]">▶</span>
            <span
              className="text-[10px] tracking-[0.22em] text-[#B89EFF] font-medium"
              style={{ writingMode: 'vertical-rl' }}
            >
              演示 {counterDisplay}
            </span>
          </button>
        ) : (
          <div className="fixed bottom-24 left-6 z-50 w-[320px] panel-hi border border-[#9D7CFF]/70 bg-[#16172A]/96 text-[#E8DFFF] backdrop-blur-sm shadow-[0_0_48px_rgba(157,124,255,0.35)]">
            {/* Header row */}
            <div className="flex items-center justify-between border-b border-[#9D7CFF]/30 px-4 py-2.5 bg-gradient-to-r from-[#1F1B3A] to-transparent">
              <div className="flex items-center gap-2.5">
                <div className="relative">
                  <CompanionVisor size={26} state={isPlaying ? 'speaking' : isPaused ? 'idle' : isPreparing ? 'thinking' : isError ? 'alert' : 'idle'} />
                </div>
                <div>
                  <div className="text-[12.5px] tracking-[0.10em] text-white font-medium">副官-薇 · 演示</div>
                  <div className="text-[9.5px] tracking-[0.22em] text-[#B89EFF] mt-0.5">
                    {isError ? `${counterDisplay} · 错误` : `${counterDisplay} · ${phaseLabel}`}
                  </div>
                </div>
              </div>
              <div className="flex gap-1">
                <button
                  onClick={() => setMinimized(true)}
                  className="w-7 h-7 flex items-center justify-center text-[#A99BD0] hover:text-white hover:bg-white/8 transition-colors text-[14px]"
                  title="缩小到边缘"
                >
                  —
                </button>
                <button
                  onClick={close}
                  className="w-7 h-7 flex items-center justify-center text-[#A99BD0] hover:text-[#FFB3D9] hover:bg-[#FFB3D9]/8 transition-colors"
                  title="关闭演示"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Progress bar */}
            <div className="h-1 bg-[#0A0E16] border-b border-[#9D7CFF]/20 relative overflow-hidden">
              <div
                className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#B89EFF] to-[#7DD3FC]"
                style={{
                  width: isPreparing
                    ? `${(prepProgress.done / Math.max(1, prepProgress.total)) * 100}%`
                    : `${((sceneIndex + 1) / totalScenes) * 100}%`,
                  boxShadow: '0 0 8px rgba(184, 158, 255, 0.6)',
                  transition: 'width 240ms ease-out',
                }}
              />
            </div>

            {/* Current scene narration preview */}
            {currentScene ? (
              <div className="px-4 py-3 border-b border-[#9D7CFF]/20 max-h-[110px] overflow-hidden">
                <div className="text-[9.5px] tracking-[0.22em] text-[#B89EFF] mb-1.5">当前场景</div>
                <p className="text-[12px] leading-relaxed text-[#E8DFFF]/90 line-clamp-4">
                  {currentScene.narration}
                </p>
              </div>
            ) : isPreparing ? (
              <div className="px-4 py-3 border-b border-[#9D7CFF]/20">
                <div className="text-[9.5px] tracking-[0.22em] text-[#B89EFF] mb-1.5">准备中</div>
                <p className="text-[12px] text-[#E8DFFF]/90">
                  缓存语音音频 · {prepProgress.done} / {prepProgress.total}
                </p>
              </div>
            ) : isDone ? (
              <div className="px-4 py-3 border-b border-[#9D7CFF]/20">
                <div className="text-[9.5px] tracking-[0.22em] text-[#4ADE80] mb-1.5">完成</div>
                <p className="text-[12px] text-[#E8DFFF]/90">
                  三个 AI 时刻演示完毕。可重播或自由操作。
                </p>
              </div>
            ) : null}

            {/* Controls */}
            <div className="px-3 py-2.5 flex items-center justify-between gap-2">
              <button
                onClick={openHowItWorks}
                className="text-[11px] tracking-[0.18em] text-[#A99BD0] hover:text-[#E8DFFF] px-2 py-1.5"
              >
                ⓘ 怎么运作
              </button>
              <div className="flex items-center gap-1.5">
                {(isPlaying || isPaused) ? (
                  <>
                    {isPlaying ? (
                      <button
                        onClick={pause}
                        className="w-9 h-9 flex items-center justify-center border border-[#9D7CFF]/40 hover:bg-[#B89EFF]/15 text-[#E8DFFF] text-[16px] transition-colors"
                        title="暂停"
                      >
                        ⏸
                      </button>
                    ) : (
                      <button
                        onClick={resume}
                        className="w-9 h-9 flex items-center justify-center border border-[#B89EFF] bg-[#B89EFF]/15 text-[#B89EFF] text-[16px] transition-colors"
                        title="继续"
                      >
                        ▶
                      </button>
                    )}
                    <button
                      onClick={skipScene}
                      className="w-9 h-9 flex items-center justify-center border border-[#9D7CFF]/40 hover:bg-[#B89EFF]/15 text-[#E8DFFF] text-[16px] transition-colors"
                      title="跳到下一场景"
                    >
                      ⏭
                    </button>
                    <button
                      onClick={toggleMute}
                      className="w-9 h-9 flex items-center justify-center border border-[#9D7CFF]/40 hover:bg-[#B89EFF]/15 text-[#E8DFFF] text-[14px] transition-colors"
                      title={muted ? '取消静音' : '静音'}
                    >
                      {muted ? '🔇' : '🔊'}
                    </button>
                  </>
                ) : null}
                {isDone ? (
                  <button
                    onClick={restart}
                    className="px-4 h-9 flex items-center justify-center gap-1.5 border border-[#B89EFF] bg-[#B89EFF]/15 text-[#B89EFF] text-[11px] tracking-[0.18em] transition-colors hover:bg-[#B89EFF]/25"
                    title="重新播放"
                  >
                    ↻ 重播
                  </button>
                ) : null}
              </div>
            </div>

            {/* Error message, if any */}
            {isError ? (
              <div className="px-4 pb-3 text-[10.5px] text-[#FFB3D9]/85 leading-snug border-t border-[#9D7CFF]/20 pt-2">
                <div className="text-[9px] tracking-[0.22em] text-[#FFB3D9] mb-1">错误 · ERROR</div>
                <pre className="whitespace-pre-wrap">{errorMsg}</pre>
              </div>
            ) : null}
          </div>
        )
      ) : null}

      <HowItWorks open={howItWorksOpen} onClose={closeHowItWorks} />
    </>
  )
}

// =====================================================================
// Splash overlay — shown on first page load before any demo activity
// =====================================================================

interface SplashProps {
  onStart: () => void
  onSkip: () => void
}

function SplashOverlay({ onStart, onSkip }: SplashProps) {
  useEffect(() => {
    function onKey(e: KeyboardEvent): void {
      if (e.key === 'Escape') onSkip()
      if (e.key === 'Enter') onStart()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onStart, onSkip])

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-6 backdrop-blur-md"
      style={{ background: 'rgba(6, 9, 18, 0.78)' }}
      onClick={onSkip}
      role="dialog"
      aria-modal="true"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="panel-hi w-full max-w-lg relative"
        style={{
          borderColor: 'rgba(184, 158, 255, 0.45)',
          boxShadow: '0 30px 90px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(184, 158, 255, 0.12), 0 0 60px rgba(157, 124, 255, 0.20)',
        }}
      >
        {/* Top accent strip */}
        <div className="h-[3px] bg-gradient-to-r from-transparent via-[#B89EFF] to-transparent" />

        <div className="p-7 text-center">
          {/* Avatar */}
          <div className="flex justify-center mb-5">
            <div className="relative">
              <div
                className="absolute inset-0 rounded-full pulse-glow"
                style={{ background: 'radial-gradient(circle, rgba(125, 211, 252, 0.30) 0%, transparent 70%)' }}
              />
              <CompanionVisor size={96} state="speaking" />
            </div>
          </div>

          {/* Title */}
          <div className="text-[11px] tracking-[0.30em] text-[#B89EFF] mb-2">
            副官-薇 · OP-VERA
          </div>
          <h2 className="text-[22px] font-medium tracking-[0.10em] text-white mb-2">
            战前简报 · 准备就绪
          </h2>
          <p className="text-[13px] leading-relaxed text-[var(--text-dim)] mb-6 max-w-sm mx-auto">
            副官将通过三个 AI 决策时刻演示这个仪表盘:
            <br />
            <span className="text-white">理解模糊意图 · 解释换装代价 · 跨情境推理</span>
            <br />
            <span className="text-[11px] tracking-[0.18em] text-[var(--text-muted)] mt-2 inline-block">
              全程约 3 分钟,可随时暂停或跳过
            </span>
          </p>

          {/* CTAs */}
          <div className="flex flex-col gap-2.5 items-stretch max-w-xs mx-auto">
            <button
              onClick={onStart}
              autoFocus
              className="btn-primary h-12 text-[14px] tracking-[0.22em] flex items-center justify-center gap-2.5"
            >
              <span className="text-[18px]">▶</span>
              开始语音演示
            </button>
            <button
              onClick={onSkip}
              className="h-10 text-[12px] tracking-[0.20em] text-[var(--text-dim)] hover:text-white transition-colors"
            >
              稍后再说,自己探索 →
            </button>
          </div>
        </div>

        {/* Bottom strip */}
        <div className="h-[3px] bg-gradient-to-r from-transparent via-[#B89EFF]/40 to-transparent" />

        {/* Corner close */}
        <button
          onClick={onSkip}
          className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center text-[var(--text-muted)] hover:text-white hover:bg-white/8 transition-colors"
          aria-label="跳过"
        >
          ✕
        </button>
      </div>
    </div>
  )
}

// =====================================================================
// Highlight overlay — follows the bounding rect of the highlighted zone
// =====================================================================

function HighlightOverlay({ zone }: { zone: DemoZone | null }) {
  const [rect, setRect] = useState<DOMRect | null>(null)

  useEffect(() => {
    if (!zone) {
      setRect(null)
      return
    }

    function measure(): void {
      const el = document.querySelector(`[data-demo-zone="${zone}"]`)
      if (el instanceof HTMLElement) {
        setRect(el.getBoundingClientRect())
      } else {
        setRect(null)
      }
    }

    measure()
    const onResize = () => measure()
    window.addEventListener('resize', onResize)
    window.addEventListener('scroll', onResize, true)
    const interval = setInterval(measure, 250)
    return () => {
      window.removeEventListener('resize', onResize)
      window.removeEventListener('scroll', onResize, true)
      clearInterval(interval)
    }
  }, [zone])

  if (!rect) return null

  return (
    <div
      aria-hidden
      style={{
        position: 'fixed',
        top: rect.top - 4,
        left: rect.left - 4,
        width: rect.width + 8,
        height: rect.height + 8,
        border: '2px solid #B89EFF',
        boxShadow:
          '0 0 24px rgba(184, 158, 255, 0.5), inset 0 0 24px rgba(184, 158, 255, 0.12)',
        pointerEvents: 'none',
        zIndex: 40,
        transition:
          'top 280ms ease-out, left 280ms ease-out, width 280ms ease-out, height 280ms ease-out',
      }}
    />
  )
}
