import type { ReactNode } from 'react'
import {
  BicycleObject,
  FridgeObject,
  PlatesObject,
  PotObject,
  SpeakerObject,
  StrollerObject,
  TvObject,
} from '../components/illustrations/objects'

// Scène du héros : une pièce de la maison, avec un objet de chaque famille à sa place
// (réfrigérateur, étagère de vaisselle, meuble suspendu avec téléviseur et enceinte,
// vélo et poussette au premier plan).
// Même main que les tuiles d'article, mais en grand, avec des aplats et de la profondeur :
// un seul visuel fort au lieu d'une mosaïque de pictogrammes (critique 1, M2).
// SVG en ligne, sans image à télécharger : rien ne retarde l'affichage sur un réseau lent.

/** Épaisseur du trait dans la scène (unités du repère 600 × 460). */
const SCENE_STROKE = 4.5

/** Sol du fond (meubles contre le mur) et sol du devant (objets au premier plan). */
const BACK_FLOOR = 380
const FRONT_FLOOR = 440

/** Dessus du meuble suspendu, sur lequel sont posés le téléviseur et l'enceinte. */
const SIDEBOARD_TOP = 270

/** Étagère murale de la vaisselle. */
const SHELF_TOP = 178

type Placement = {
  id: string
  object: ReactNode
  /** Centre de l'objet en abscisse, dans le repère de la scène. */
  centerX: number
  /** Ligne sur laquelle l'objet est posé. */
  floorY: number
  scale: number
  /** Aplat blanc sous le trait (appareils) ; non pour les objets ajourés (vélo). */
  filled: boolean
}

/** Objets d'arrière-plan, dessinés d'abord. */
const BACK_OBJECTS: Placement[] = [
  { id: 'refrigerateur', object: <FridgeObject />, centerX: 88, floorY: BACK_FLOOR, scale: 3, filled: true },
  { id: 'marmite', object: <PotObject />, centerX: 212, floorY: SHELF_TOP, scale: 1, filled: true },
  { id: 'assiettes', object: <PlatesObject />, centerX: 286, floorY: SHELF_TOP, scale: 0.72, filled: true },
  { id: 'televiseur', object: <TvObject />, centerX: 428, floorY: SIDEBOARD_TOP, scale: 1.75, filled: true },
  { id: 'enceinte', object: <SpeakerObject />, centerX: 548, floorY: SIDEBOARD_TOP, scale: 0.95, filled: true },
]

/** Objets du premier plan, dessinés par-dessus. */
const FRONT_OBJECTS: Placement[] = [
  { id: 'velo', object: <BicycleObject />, centerX: 236, floorY: FRONT_FLOOR, scale: 2.2, filled: false },
  { id: 'poussette', object: <StrollerObject />, centerX: 498, floorY: FRONT_FLOOR, scale: 1.55, filled: true },
]

function PlacedObject({ placement }: { placement: Placement }) {
  const offsetX = placement.centerX - 60 * placement.scale
  const offsetY = placement.floorY - 100 * placement.scale
  const fill = placement.filled ? 'var(--color-surface)' : 'none'
  return (
    <g
      transform={`translate(${offsetX} ${offsetY}) scale(${placement.scale})`}
      strokeWidth={SCENE_STROKE / placement.scale}
      fill={fill}
    >
      {placement.object}
    </g>
  )
}

/** Ombre portée au sol, sous un objet. */
function Shadow({ placement, width }: { placement: Placement; width: number }) {
  return (
    <ellipse
      cx={placement.centerX}
      cy={placement.floorY}
      rx={width / 2}
      ry="5"
      fill="var(--color-ink)"
      opacity="0.08"
    />
  )
}

/** Meuble de télévision suspendu : deux portes, deux boutons ; la poussette passe dessous. */
function Sideboard() {
  return (
    <g fill="var(--color-surface)">
      <rect x="330" y={SIDEBOARD_TOP} width="252" height="48" rx="8" />
      <path d="M456 278v32" fill="none" />
      <circle cx="442" cy="294" r="3" fill="var(--color-ink)" stroke="none" />
      <circle cx="470" cy="294" r="3" fill="var(--color-ink)" stroke="none" />
    </g>
  )
}

/** Étagère murale de la vaisselle, avec ses deux équerres. */
function Shelf() {
  return (
    <g fill="var(--color-surface)">
      <rect x="164" y={SHELF_TOP} width="160" height="10" rx="4" />
      <path d="M184 188v14h14M304 188v14h-14" fill="none" />
    </g>
  )
}

export function HeroScene({ className = '' }: { className?: string }) {
  const firstBack = BACK_OBJECTS[0]
  const bicycle = FRONT_OBJECTS[0]
  const stroller = FRONT_OBJECTS[1]

  return (
    <svg viewBox="0 0 600 460" aria-hidden="true" focusable="false" className={className}>
      {/* Décor : mur, grande arche, soleil pâle, sol et tapis. */}
      <rect width="600" height="460" fill="var(--color-surface-muted)" />
      <path d="M150 460V200a150 150 0 0 1 300 0V460z" fill="var(--color-disc)" />
      <circle cx="300" cy="96" r="42" fill="var(--color-accent-tint)" />
      <rect y={BACK_FLOOR} width="600" height={460 - BACK_FLOOR} fill="var(--color-line)" />
      <rect x="110" y="412" width="470" height="36" rx="18" fill="var(--color-tile-clay)" />

      {firstBack === undefined ? null : <Shadow placement={firstBack} width={140} />}
      {bicycle === undefined ? null : <Shadow placement={bicycle} width={220} />}
      {stroller === undefined ? null : <Shadow placement={stroller} width={130} />}

      <g
        stroke="var(--color-ink)"
        strokeWidth={SCENE_STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      >
        <Shelf />
        <Sideboard />
        {BACK_OBJECTS.map((placement) => (
          <PlacedObject key={placement.id} placement={placement} />
        ))}
        {FRONT_OBJECTS.map((placement) => (
          <PlacedObject key={placement.id} placement={placement} />
        ))}
      </g>
    </svg>
  )
}
