import type { ReactNode } from 'react'
import {
  BicycleObject,
  ElectronicsObject,
  FridgeObject,
  FurnitureObject,
  KitchenwareObject,
  ParcelObject,
  StrollerObject,
} from './family-objects'

// Illustration d'une famille : disque décoratif, ombre, sol et objet.
// Le disque change de coin selon la famille pour varier les tuiles sans ajouter de couleur.

type Corner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'

type Art = {
  object: ReactNode
  corner: Corner
}

const ARTS: Record<string, Art> = {
  VEL: { object: <BicycleObject />, corner: 'top-right' },
  GEM: { object: <FridgeObject />, corner: 'bottom-left' },
  ELE: { object: <ElectronicsObject />, corner: 'top-left' },
  VAI: { object: <KitchenwareObject />, corner: 'bottom-right' },
  MEU: { object: <FurnitureObject />, corner: 'top-right' },
  BEB: { object: <StrollerObject />, corner: 'bottom-left' },
}

const FALLBACK_ART: Art = { object: <ParcelObject />, corner: 'top-left' }

const DISC_CENTERS: Record<Corner, { cx: number; cy: number }> = {
  'top-left': { cx: 18, cy: 20 },
  'top-right': { cx: 102, cy: 20 },
  'bottom-left': { cx: 18, cy: 102 },
  'bottom-right': { cx: 102, cy: 102 },
}

type Props = {
  familyCode: string
  className?: string
}

export function FamilyIllustration({ familyCode, className }: Props) {
  const art = ARTS[familyCode] ?? FALLBACK_ART
  const disc = DISC_CENTERS[art.corner]
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" focusable="false" className={className}>
      <circle cx={disc.cx} cy={disc.cy} r="46" fill="var(--color-disc)" />
      <ellipse cx="60" cy="101" rx="38" ry="3" fill="var(--color-ink)" opacity="0.06" />
      <g
        fill="none"
        stroke="var(--color-ink)"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M20 100h80" />
        {art.object}
      </g>
    </svg>
  )
}
