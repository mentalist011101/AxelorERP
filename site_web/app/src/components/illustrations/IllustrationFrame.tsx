import type { ReactNode } from 'react'
import { LINE_WIDTH } from './line-art'

// Cadre commun des illustrations (inspiration.md, 2.3) : grand disque décoratif dans un coin,
// ombre au sol, ligne de sol, puis l'objet dessiné au trait dans la couleur du texte.
// Le trait fait 2,5 px à l'écran quelle que soit la taille du dessin (classe « line-art »,
// critique 3, m42) : héros, tuiles, cartes et fiche ont la même main.

export type Corner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'

const DISC_CENTERS: Record<Corner, { cx: number; cy: number }> = {
  'top-left': { cx: 18, cy: 20 },
  'top-right': { cx: 102, cy: 20 },
  'bottom-left': { cx: 18, cy: 102 },
  'bottom-right': { cx: 102, cy: 102 },
}

type Props = {
  corner: Corner
  /** Sans disque : pour les tuiles qui ont déjà leur propre fond coloré. */
  showDisc?: boolean
  /** Cadrage 5:3 resserré autour des objets et du sol (tuiles de familles), au lieu du carré entier. */
  wide?: boolean
  className?: string
  children: ReactNode
}

export function IllustrationFrame({ corner, showDisc = true, wide = false, className, children }: Props) {
  const disc = DISC_CENTERS[corner]
  const viewBox = wide ? '0 34 120 72' : '0 0 120 120'
  return (
    <svg viewBox={viewBox} aria-hidden="true" focusable="false" className={`line-art ${className ?? ''}`}>
      {showDisc ? <circle cx={disc.cx} cy={disc.cy} r="46" fill="var(--color-disc)" /> : null}
      <ellipse cx="60" cy="101" rx="38" ry="3" fill="var(--color-ink)" opacity="0.06" />
      <g
        fill="none"
        stroke="var(--color-ink)"
        style={{ strokeWidth: LINE_WIDTH }}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M20 100h80" />
        {children}
      </g>
    </svg>
  )
}

type PlacedProps = {
  /** Abscisse du centre de l'objet dans le repère 120 × 120. */
  centerX: number
  /** Échelle de l'objet (1 = taille normale) ; il reste posé sur le sol (y = 100). */
  scale: number
  children: ReactNode
}

/**
 * Place un objet réduit dans une composition. Le trait n'a pas à être compensé : il est
 * fixé en pixels d'écran (line-art), donc identique pour tous les objets.
 */
export function Placed({ centerX, scale, children }: PlacedProps) {
  const offsetX = centerX - 60 * scale
  const offsetY = 100 - 100 * scale
  return (
    <g transform={`translate(${offsetX} ${offsetY}) scale(${scale})`}>
      {children}
    </g>
  )
}
