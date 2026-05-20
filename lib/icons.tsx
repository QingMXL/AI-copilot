// Hand-drawn inline SVG iconography for equipment slots and UI controls.
// Pure SVG (no external assets) — visual placeholders that read as "tactical kit"
// without infringing on game art. Color via currentColor.

import type { SVGProps } from 'react'
import type { EquipSlot, Equipment } from './types'

type IconProps = SVGProps<SVGSVGElement> & { size?: number }

function Frame({ size = 24, children, ...rest }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.4}
      strokeLinecap="square"
      strokeLinejoin="miter"
      {...rest}
    >
      {children}
    </svg>
  )
}

// =====================================================================
// Equipment slot silhouettes
// =====================================================================

export function PrimaryIcon(p: IconProps) {
  // Assault rifle silhouette
  return (
    <Frame {...p}>
      <path d="M3 16 H22 L24 14 H29 V18 H24 L22 16" />
      <path d="M14 16 V20 H17 V16" />
      <path d="M9 13 H13 V16" fill="currentColor" fillOpacity="0.3" />
      <circle cx="20" cy="16" r="1" fill="currentColor" />
    </Frame>
  )
}

export function SecondaryIcon(p: IconProps) {
  // Pistol silhouette
  return (
    <Frame {...p}>
      <path d="M9 13 H22 L24 15 V18 H20 L18 22 H14 L13 18 H9 Z" />
      <path d="M22 15 H26" />
      <circle cx="20" cy="16" r="0.6" fill="currentColor" />
    </Frame>
  )
}

export function HelmetIcon(p: IconProps) {
  return (
    <Frame {...p}>
      <path d="M7 19 C7 11, 12 7, 16 7 C20 7, 25 11, 25 19 V21 H7 Z" />
      <path d="M7 17 H25" />
      <path d="M15 11 H19" strokeOpacity="0.5" />
      <path d="M11 21 V25 H21 V21" />
    </Frame>
  )
}

export function ArmorIcon(p: IconProps) {
  return (
    <Frame {...p}>
      <path d="M9 8 L12 6 H20 L23 8 V20 L20 26 H12 L9 20 Z" />
      <path d="M9 12 H23" strokeOpacity="0.5" />
      <path d="M16 6 V26" strokeOpacity="0.4" />
      <rect x="14" y="14" width="4" height="6" strokeOpacity="0.5" />
    </Frame>
  )
}

export function MedicalIcon(p: IconProps) {
  return (
    <Frame {...p}>
      <rect x="6" y="10" width="20" height="14" />
      <path d="M6 14 H26" strokeOpacity="0.4" />
      <path d="M14 16 H18 V18 H20 V22 H18 V24 M14 22 H12 V18 H14 Z" fill="currentColor" fillOpacity="0.85" />
      <path d="M10 10 V8 H22 V10" />
    </Frame>
  )
}

export function UtilityIcon(p: IconProps) {
  // Tactical grenade/flashlight composite
  return (
    <Frame {...p}>
      <circle cx="16" cy="18" r="7" />
      <path d="M16 11 V6 H14 V11" />
      <path d="M12 6 H20" />
      <circle cx="16" cy="18" r="3" fill="currentColor" fillOpacity="0.25" />
    </Frame>
  )
}

export function BackpackIcon(p: IconProps) {
  return (
    <Frame {...p}>
      <path d="M9 11 V25 H23 V11 C23 9, 21 8, 19 8 H13 C11 8, 9 9, 9 11 Z" />
      <path d="M13 8 V5 H19 V8" />
      <path d="M9 16 H23" strokeOpacity="0.4" />
      <rect x="13" y="18" width="6" height="3" strokeOpacity="0.5" />
    </Frame>
  )
}

const SLOT_ICONS: Record<EquipSlot, (p: IconProps) => React.ReactElement> = {
  primary: PrimaryIcon,
  secondary: SecondaryIcon,
  helmet: HelmetIcon,
  armor: ArmorIcon,
  medical: MedicalIcon,
  utility: UtilityIcon,
  backpack: BackpackIcon,
}

export function SlotIcon({ slot, ...rest }: { slot: EquipSlot } & IconProps) {
  const Icon = SLOT_ICONS[slot]
  return <Icon {...rest} />
}

// Pick a more specific icon for an equipment item based on its archetype
export function EquipmentIcon({ equipment, ...rest }: { equipment: Equipment } & IconProps) {
  return <SlotIcon {...rest} slot={equipment.type} />
}

// =====================================================================
// UI / status icons
// =====================================================================

export function SkullIcon(p: IconProps) {
  return (
    <Frame {...p}>
      <path d="M10 8 C7 8, 5 11, 5 15 C5 19, 8 22, 8 23 V26 H12 V23 H20 V26 H24 V23 C24 22, 27 19, 27 15 C27 11, 25 8, 22 8 Z" />
      <circle cx="11" cy="16" r="1.6" fill="currentColor" />
      <circle cx="21" cy="16" r="1.6" fill="currentColor" />
      <path d="M14 19 L14 21 L18 21 L18 19" />
    </Frame>
  )
}

export function CreditIcon(p: IconProps) {
  return (
    <Frame {...p}>
      <circle cx="16" cy="16" r="11" />
      <path d="M20 12 C19 10, 13 10, 12 13 C11 16, 20 16, 20 19 C20 22, 13 22, 12 20" />
    </Frame>
  )
}

export function ShieldIcon(p: IconProps) {
  return (
    <Frame {...p}>
      <path d="M16 4 L26 8 V16 C26 21, 21 25, 16 28 C11 25, 6 21, 6 16 V8 Z" />
    </Frame>
  )
}

export function CrosshairIcon(p: IconProps) {
  return (
    <Frame {...p}>
      <circle cx="16" cy="16" r="9" />
      <circle cx="16" cy="16" r="2" fill="currentColor" />
      <path d="M16 3 V8 M16 24 V29 M3 16 H8 M24 16 H29" />
    </Frame>
  )
}

export function MoonIcon(p: IconProps) {
  return (
    <Frame {...p}>
      <path d="M22 19 A9 9 0 1 1 13 6 A7 7 0 0 0 22 19 Z" />
    </Frame>
  )
}

export function SunIcon(p: IconProps) {
  return (
    <Frame {...p}>
      <circle cx="16" cy="16" r="5" />
      <path d="M16 3 V6 M16 26 V29 M3 16 H6 M26 16 H29 M7 7 L9 9 M23 23 L25 25 M7 25 L9 23 M23 9 L25 7" />
    </Frame>
  )
}

export function DuskIcon(p: IconProps) {
  return (
    <Frame {...p}>
      <path d="M5 22 H27" />
      <path d="M9 22 A7 7 0 0 1 23 22" />
      <path d="M16 12 V9 M9 14 L11 16 M23 14 L21 16" />
    </Frame>
  )
}

export function EyeIcon(p: IconProps) {
  return (
    <Frame {...p}>
      <path d="M3 16 C7 9, 12 7, 16 7 C20 7, 25 9, 29 16 C25 23, 20 25, 16 25 C12 25, 7 23, 3 16 Z" />
      <circle cx="16" cy="16" r="4" />
      <circle cx="16" cy="16" r="1.6" fill="currentColor" />
    </Frame>
  )
}

export function WarningIcon(p: IconProps) {
  return (
    <Frame {...p}>
      <path d="M16 4 L29 26 H3 Z" />
      <path d="M16 12 V18" />
      <circle cx="16" cy="22" r="1" fill="currentColor" />
    </Frame>
  )
}

export function ExtractionIcon(p: IconProps) {
  // Stylized arrow exiting a circle (extraction point)
  return (
    <Frame {...p}>
      <circle cx="12" cy="16" r="7" strokeOpacity="0.6" />
      <path d="M12 16 H26" />
      <path d="M22 12 L26 16 L22 20" />
    </Frame>
  )
}

export function MapPinIcon(p: IconProps) {
  return (
    <Frame {...p}>
      <path d="M16 4 C11 4, 7 8, 7 13 C7 19, 16 28, 16 28 C16 28, 25 19, 25 13 C25 8, 21 4, 16 4 Z" />
      <circle cx="16" cy="13" r="3" fill="currentColor" fillOpacity="0.6" />
    </Frame>
  )
}

// =====================================================================
// Faction sigil — small abstract emblem
// =====================================================================

export function FactionEmblem({ faction, ...rest }: { faction: 'Drifters' | 'Syndicate' | 'Remnant' } & IconProps) {
  if (faction === 'Drifters') {
    return (
      <Frame {...rest}>
        <path d="M16 3 L29 16 L16 29 L3 16 Z" />
        <path d="M16 9 L23 16 L16 23 L9 16 Z" fill="currentColor" fillOpacity="0.3" />
        <circle cx="16" cy="16" r="2" fill="currentColor" />
      </Frame>
    )
  }
  if (faction === 'Syndicate') {
    return (
      <Frame {...rest}>
        <path d="M16 3 L28 10 V22 L16 29 L4 22 V10 Z" />
        <path d="M10 12 L16 16 L22 12 M16 16 V24" />
      </Frame>
    )
  }
  return (
    <Frame {...rest}>
      <circle cx="16" cy="16" r="12" />
      <path d="M8 16 L16 8 L24 16 L16 24 Z" fill="currentColor" fillOpacity="0.3" />
      <path d="M16 8 V24 M8 16 H24" />
    </Frame>
  )
}

// =====================================================================
// Companion visor / avatar SVG — the AI advisor's face
// =====================================================================

export interface VisorProps {
  size?: number
  state?: 'idle' | 'thinking' | 'speaking' | 'alert'
  className?: string
}

export function CompanionVisor({ size = 64, state = 'idle', className = '' }: VisorProps) {
  const visorColor =
    state === 'alert' ? '#FB923C' :
    state === 'thinking' ? '#A855F7' :
    state === 'speaking' ? '#7DD3FC' :
                            '#7DD3FC'
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      aria-hidden
    >
      <defs>
        <linearGradient id="helmShade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2A3344" />
          <stop offset="100%" stopColor="#10141E" />
        </linearGradient>
        <radialGradient id="visorGlow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor={visorColor} stopOpacity="1" />
          <stop offset="60%" stopColor={visorColor} stopOpacity="0.6" />
          <stop offset="100%" stopColor={visorColor} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Outer helmet */}
      <path
        d="M14 30 C14 18, 22 12, 32 12 C42 12, 50 18, 50 30 V42 C50 48, 46 52, 42 52 H22 C18 52, 14 48, 14 42 Z"
        fill="url(#helmShade)"
        stroke="rgba(255,255,255,0.18)"
        strokeWidth="1"
      />

      {/* Top antenna nub */}
      <line x1="32" y1="8" x2="32" y2="12" stroke="rgba(255,255,255,0.4)" strokeWidth="1" />
      <circle cx="32" cy="7" r="1.2" fill={visorColor} />

      {/* Side plates */}
      <path d="M14 30 L18 28 V42 L14 40" fill="rgba(0,0,0,0.35)" />
      <path d="M50 30 L46 28 V42 L50 40" fill="rgba(0,0,0,0.35)" />

      {/* Visor opening */}
      <path
        d="M18 30 H46 V34 C46 38, 42 40, 32 40 C22 40, 18 38, 18 34 Z"
        fill="#070A12"
        stroke="rgba(255,255,255,0.25)"
        strokeWidth="0.8"
      />

      {/* Visor glow strip */}
      <rect
        x="20" y="32" width="24" height="3"
        fill={visorColor}
        className={state === 'idle' ? 'blink-visor' : ''}
        style={{ filter: `drop-shadow(0 0 4px ${visorColor})` }}
      />

      {/* Bottom mouth grille */}
      <path d="M26 45 H38 V48 H26 Z" fill="rgba(0,0,0,0.4)" stroke="rgba(255,255,255,0.10)" strokeWidth="0.6" />
      <line x1="29" y1="45" x2="29" y2="48" stroke="rgba(255,255,255,0.15)" strokeWidth="0.5" />
      <line x1="32" y1="45" x2="32" y2="48" stroke="rgba(255,255,255,0.15)" strokeWidth="0.5" />
      <line x1="35" y1="45" x2="35" y2="48" stroke="rgba(255,255,255,0.15)" strokeWidth="0.5" />

      {/* Glow halo behind visor when speaking */}
      {state === 'speaking' || state === 'thinking' || state === 'alert' ? (
        <circle cx="32" cy="34" r="14" fill="url(#visorGlow)" opacity="0.5" />
      ) : null}
    </svg>
  )
}
