// Procedural map "satellite" art — pure SVG, no external assets.
// Each map gets a different palette + layout sketch (buildings, roads, hot zones).

import type { MapDef, Difficulty } from './types'

// =====================================================================
// Palettes per map
// =====================================================================

interface MapPalette {
  ground: string
  groundHi: string
  road: string
  building: string
  buildingHi: string
  water?: string
  accent: string
}

function paletteFor(mapId: string): MapPalette {
  switch (mapId) {
    case 'm_abandoned_docks':
      return {
        ground: '#1A2533',
        groundHi: '#22304A',
        road: '#384B66',
        building: '#0E1622',
        buildingHi: '#15202E',
        water: '#102438',
        accent: '#4ADE80',
      }
    case 'm_coastal_ruins':
      return {
        ground: '#211A26',
        groundHi: '#2E2335',
        road: '#473752',
        building: '#1A0F22',
        buildingHi: '#241828',
        accent: '#F59E0B',
      }
    case 'm_core_blacksite':
      return {
        ground: '#0F1320',
        groundHi: '#161B2C',
        road: '#23304A',
        building: '#080A12',
        buildingHi: '#0E1220',
        accent: '#EF4444',
      }
    default:
      return {
        ground: '#1A1F2C',
        groundHi: '#232A3C',
        road: '#384258',
        building: '#0F1320',
        buildingHi: '#171C28',
        accent: '#7DD3FC',
      }
  }
}

function difficultyColor(d: Difficulty): string {
  switch (d) {
    case 'low':     return '#4ADE80'
    case 'medium':  return '#F59E0B'
    case 'high':    return '#FB923C'
    case 'extreme': return '#EF4444'
  }
}

// =====================================================================
// Building layouts per map — deterministic, hand-tuned for character
// =====================================================================

type Rect = { x: number; y: number; w: number; h: number; hi?: boolean }

function buildingsFor(mapId: string): Rect[] {
  if (mapId === 'm_abandoned_docks') {
    // Long pier-style buildings, harbor strip
    return [
      { x: 18, y: 30, w: 60, h: 14 },
      { x: 18, y: 50, w: 22, h: 30, hi: true },
      { x: 44, y: 50, w: 34, h: 16 },
      { x: 44, y: 70, w: 14, h: 18 },
      { x: 64, y: 70, w: 14, h: 18, hi: true },
      { x: 95, y: 35, w: 28, h: 22 },
      { x: 95, y: 62, w: 12, h: 26, hi: true },
      { x: 113, y: 62, w: 14, h: 26 },
      { x: 140, y: 40, w: 30, h: 16 },
      { x: 140, y: 62, w: 14, h: 30 },
      { x: 160, y: 62, w: 10, h: 18 },
      { x: 160, y: 82, w: 10, h: 10, hi: true },
    ]
  }
  if (mapId === 'm_coastal_ruins') {
    // Scattered ruined blocks — irregular
    return [
      { x: 14, y: 22, w: 22, h: 22, hi: true },
      { x: 40, y: 18, w: 14, h: 18 },
      { x: 58, y: 26, w: 18, h: 14 },
      { x: 22, y: 50, w: 12, h: 12 },
      { x: 40, y: 46, w: 26, h: 28 },
      { x: 72, y: 46, w: 14, h: 20, hi: true },
      { x: 90, y: 22, w: 30, h: 14 },
      { x: 90, y: 42, w: 14, h: 30 },
      { x: 110, y: 42, w: 18, h: 18 },
      { x: 110, y: 65, w: 18, h: 14 },
      { x: 134, y: 30, w: 18, h: 30 },
      { x: 134, y: 66, w: 30, h: 18, hi: true },
    ]
  }
  if (mapId === 'm_core_blacksite') {
    // Dense urban grid with a central fortified compound
    return [
      { x: 12, y: 14, w: 18, h: 14 },
      { x: 34, y: 14, w: 14, h: 18 },
      { x: 52, y: 18, w: 18, h: 14 },
      { x: 74, y: 14, w: 14, h: 22 },
      { x: 92, y: 14, w: 22, h: 16 },
      { x: 118, y: 14, w: 18, h: 20 },
      { x: 140, y: 18, w: 14, h: 14 },
      { x: 12, y: 38, w: 18, h: 28 },
      { x: 34, y: 42, w: 14, h: 14 },
      { x: 52, y: 42, w: 70, h: 30, hi: true }, // central compound
      { x: 126, y: 42, w: 14, h: 18 },
      { x: 144, y: 42, w: 18, h: 18 },
      { x: 12, y: 72, w: 22, h: 16 },
      { x: 36, y: 76, w: 14, h: 14 },
      { x: 52, y: 78, w: 22, h: 12 },
      { x: 78, y: 78, w: 18, h: 12 },
      { x: 100, y: 78, w: 22, h: 14, hi: true },
      { x: 126, y: 70, w: 16, h: 20 },
      { x: 146, y: 72, w: 14, h: 16 },
    ]
  }
  return []
}

// =====================================================================
// Extraction points + risk zones
// =====================================================================

interface MapMarker {
  type: 'ext' | 'risk-hi' | 'risk-mid'
  x: number
  y: number
  label?: string
  pct?: number
}

function markersFor(mapId: string): MapMarker[] {
  if (mapId === 'm_abandoned_docks') {
    return [
      { type: 'ext', x: 10,  y: 50, label: '北码头', pct: 90 },
      { type: 'ext', x: 165, y: 80, label: '南门',  pct: 90 },
      { type: 'risk-mid', x: 95, y: 45 },
    ]
  }
  if (mapId === 'm_coastal_ruins') {
    return [
      { type: 'ext', x: 8,  y: 80, label: '西', pct: 80 },
      { type: 'ext', x: 168, y: 18, label: '东北', pct: 70 },
      { type: 'risk-hi', x: 100, y: 48 },
      { type: 'risk-mid', x: 50, y: 58 },
    ]
  }
  if (mapId === 'm_core_blacksite') {
    return [
      { type: 'ext', x: 4, y: 50, label: '西通道', pct: 60 },
      { type: 'ext', x: 168, y: 80, label: '南出口', pct: 50 },
      { type: 'risk-hi', x: 86, y: 56 },   // central compound
      { type: 'risk-hi', x: 130, y: 24 },
      { type: 'risk-mid', x: 40, y: 80 },
    ]
  }
  return []
}

// =====================================================================
// Components
// =====================================================================

export function MapArt({ map, height = 220, compact = false }: { map: MapDef; height?: number; compact?: boolean }) {
  const p = paletteFor(map.id)
  const rects = buildingsFor(map.id)
  const markers = markersFor(map.id)
  const diffColor = difficultyColor(map.difficulty)
  const isWater = map.zone === 'coast'

  return (
    <svg
      viewBox="0 0 180 100"
      preserveAspectRatio="xMidYMid slice"
      width="100%"
      height={height}
      style={{ display: 'block' }}
      aria-label={`${map.name} 战术地图`}
    >
      <defs>
        <linearGradient id={`g-ground-${map.id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={p.groundHi} />
          <stop offset="100%" stopColor={p.ground} />
        </linearGradient>
        <pattern id={`p-grid-${map.id}`} width="10" height="10" patternUnits="userSpaceOnUse">
          <path d="M 10 0 L 0 0 0 10" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="0.4" />
        </pattern>
        <radialGradient id={`r-hi-${map.id}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#EF4444" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#EF4444" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`r-mid-${map.id}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Ground */}
      <rect x="0" y="0" width="180" height="100" fill={`url(#g-ground-${map.id})`} />
      <rect x="0" y="0" width="180" height="100" fill={`url(#p-grid-${map.id})`} />

      {/* Water (for coast maps) */}
      {isWater ? (
        <path
          d="M 0 90 L 30 86 L 60 92 L 90 88 L 120 92 L 150 86 L 180 90 V 100 H 0 Z"
          fill={p.water ?? '#0E1E2E'}
          opacity="0.95"
        />
      ) : null}

      {/* Roads */}
      <g stroke={p.road} strokeWidth="1.2" strokeOpacity="0.6">
        <path d="M 0 38 H 180" />
        <path d="M 0 68 H 180" />
        <path d="M 30 0 V 100" />
        <path d="M 90 0 V 100" />
        <path d="M 138 0 V 100" />
      </g>

      {/* Buildings */}
      {rects.map((r, i) => (
        <g key={i}>
          <rect
            x={r.x} y={r.y} width={r.w} height={r.h}
            fill={r.hi ? p.buildingHi : p.building}
            stroke="rgba(255,255,255,0.12)"
            strokeWidth="0.4"
          />
          {/* tiny windows for compounds */}
          {r.hi && r.w > 18 ? (
            <g fill="rgba(212,160,76,0.35)">
              <rect x={r.x + 2} y={r.y + 2} width="1" height="1" />
              <rect x={r.x + 5} y={r.y + 2} width="1" height="1" />
              <rect x={r.x + r.w - 4} y={r.y + 2} width="1" height="1" />
              <rect x={r.x + 2} y={r.y + r.h - 3} width="1" height="1" />
            </g>
          ) : null}
        </g>
      ))}

      {/* Risk zones */}
      {markers.filter(m => m.type !== 'ext').map((m, i) => (
        <g key={`risk-${i}`}>
          <circle
            cx={m.x} cy={m.y} r={m.type === 'risk-hi' ? 22 : 16}
            fill={`url(#r-${m.type === 'risk-hi' ? 'hi' : 'mid'}-${map.id})`}
          />
          <circle
            cx={m.x} cy={m.y} r={m.type === 'risk-hi' ? 4 : 3}
            fill={m.type === 'risk-hi' ? '#EF4444' : '#F59E0B'}
            opacity="0.9"
          />
        </g>
      ))}

      {/* Extraction points */}
      {markers.filter(m => m.type === 'ext').map((m, i) => (
        <g key={`ext-${i}`}>
          <circle cx={m.x} cy={m.y} r="7" fill="none" stroke="#4ADE80" strokeOpacity="0.6" strokeWidth="0.5" />
          <circle cx={m.x} cy={m.y} r="3" fill="#4ADE80" />
          {!compact && m.label ? (
            <text x={m.x + 9} y={m.y + 2.5} fontSize="3.6" fill="#4ADE80" opacity="0.85" fontFamily="ui-sans-serif">
              {m.label}{m.pct != null ? ` ${m.pct}%` : ''}
            </text>
          ) : null}
        </g>
      ))}

      {/* Difficulty corner indicator */}
      {!compact ? (
        <g>
          <rect x="2" y="2" width="2" height="14" fill={diffColor} opacity="0.8" />
        </g>
      ) : null}
    </svg>
  )
}

// Tiny thumbnail for use in map selector
export function MapThumbnail({ map, height = 56 }: { map: MapDef; height?: number }) {
  return <MapArt map={map} height={height} compact />
}
