import type { ReactNode } from 'react'
import { lineWidth } from './line-art'
import { PATTERN_SHAPES, patternShapeId, VEIL_CENTERS, veilId, type PatternShape } from './pattern-ids'

// Définitions des motifs de familles (critique 3, m41 ; critique 4, m50 ; critique 5, M10).
// Chaque motif est dessiné UNE fois ici, dans un SVG invisible monté une seule fois (App.tsx).
// Les cartes le réutilisent par <use href="#dlec-motif-…"> : le navigateur recopie le dessin,
// React n'a plus à créer des centaines d'éléments par carte.
//
// Les couleurs restent celles de la carte : un élément recopié par <use> hérite des
// propriétés CSS de l'élément <use>, donc de --pattern-base et --pattern-deep posées sur le
// SVG de la carte. Les formes sont regroupées en quelques <path> (un chemin peut contenir
// des dizaines de cercles) : une dizaine d'éléments par motif au plus.
//
// Les motifs, tirés des formes de chaque famille, comme le papier d'emballage d'un grand
// magasin, sans objet reconnaissable :
// - vélos : rayons et cercles, en éventail depuis un coin ;
// - gros électroménager : façade en grille, hublots et plaques ;
// - électronique : ondes de signal ;
// - vaisselle : treillis de faïence (cercles entrelacés), avec des points ou des fleurs ;
// - meubles : parquet en chevrons ;
// - bébé : écailles douces, comme des festons superposés ;
// - famille inconnue : bandes d'adhésif de colis.
// Repère 120 × 120 ; trait fin fixé en pixels d'écran (vector-effect), comme les dessins.

const DEEP = 'var(--pattern-deep)'
const LIGHT = 'var(--color-surface)'
/** Trait d'épaisseur constante à l'écran : posé sur chaque forme, car il ne s'hérite pas. */
const FIXED_STROKE = 'non-scaling-stroke'

/** Un cercle écrit comme morceau de chemin (deux demi-arcs), pour en réunir beaucoup dans un <path>. */
function circlePath(cx: number, cy: number, radius: number): string {
  const left = cx - radius
  const diameter = 2 * radius
  return `M${left} ${cy}a${radius} ${radius} 0 1 0 ${diameter} 0a${radius} ${radius} 0 1 0 ${-diameter} 0z`
}

/** Un carré à coins arrondis écrit comme morceau de chemin. */
function roundedSquarePath(x: number, y: number, size: number, radius: number): string {
  const straight = size - 2 * radius
  const corner = `${radius} ${radius} 0 0 1`
  return (
    `M${x + radius} ${y}h${straight}a${corner} ${radius} ${radius}` +
    `v${straight}a${corner} ${-radius} ${radius}` +
    `h${-straight}a${corner} ${-radius} ${-radius}` +
    `v${-straight}a${corner} ${radius} ${-radius}z`
  )
}

/** Chemin de `count` rayons entre les rayons `inner` et `outer`, sur un angle donné. */
function raysPath(cx: number, cy: number, inner: number, outer: number, fromDegrees: number, toDegrees: number, count: number): string {
  const segments: string[] = []
  const step = (toDegrees - fromDegrees) / (count - 1)
  for (let index = 0; index < count; index += 1) {
    const radians = ((fromDegrees + step * index) * Math.PI) / 180
    const x1 = cx + inner * Math.cos(radians)
    const y1 = cy + inner * Math.sin(radians)
    const x2 = cx + outer * Math.cos(radians)
    const y2 = cy + outer * Math.sin(radians)
    segments.push(`M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`)
  }
  return segments.join('')
}

/** Vélos : un éventail de rayons et trois cercles, centré dans le coin bas droit. */
function SpokesPattern() {
  const rays = raysPath(120, 120, 22, 96, 180, 270, 13)
  const rims = circlePath(120, 120, 104) + circlePath(120, 120, 62) + circlePath(26, 28, 12)
  return (
    <>
      <path d={rims} fill="none" stroke={DEEP} vectorEffect={FIXED_STROKE} />
      <circle cx="120" cy="120" r="96" fill="none" stroke={DEEP} strokeDasharray="2 5" vectorEffect={FIXED_STROKE} style={lineWidth(0.4)} />
      <path d={rays} fill="none" stroke={DEEP} vectorEffect={FIXED_STROKE} style={lineWidth(0.4)} />
      <circle cx="120" cy="120" r="22" fill={LIGHT} fillOpacity="0.7" stroke={DEEP} vectorEffect={FIXED_STROKE} />
      <circle cx="26" cy="28" r="3" fill={DEEP} />
    </>
  )
}

type AppliancePaths = {
  panels: string
  portholes: string
  innerRings: string
  burners: string
  handles: string
}

/** Quatre feux d'une plaque de cuisson, centrés sur (cx, cy). */
function burnersPath(cx: number, cy: number): string {
  const topLeft = circlePath(cx - 6, cy - 6, 3.2)
  const topRight = circlePath(cx + 6, cy - 6, 3.2)
  const bottomLeft = circlePath(cx - 6, cy + 6, 3.2)
  const bottomRight = circlePath(cx + 6, cy + 6, 3.2)
  return topLeft + topRight + bottomLeft + bottomRight
}

/**
 * Façade de 5 × 5 panneaux, qui déborde du cadre de la même quantité de chaque côté : le
 * recadrage de la fiche (4:3) reste symétrique et les variantes décalées restent couvertes.
 * Un panneau sur trois porte un hublot, un sur trois une plaque, un sur trois une poignée.
 */
function appliancePaths(): AppliancePaths {
  const paths: AppliancePaths = { panels: '', portholes: '', innerRings: '', burners: '', handles: '' }
  for (let row = 0; row < 5; row += 1) {
    for (let column = 0; column < 5; column += 1) {
      const x = -28 + column * 36
      const y = -28 + row * 36
      const centerX = x + 16
      const centerY = y + 16
      const kind = (row + column) % 3
      paths.panels += roundedSquarePath(x, y, 32, 7)
      if (kind === 0) {
        paths.portholes += circlePath(centerX, centerY, 9)
        paths.innerRings += circlePath(centerX, centerY, 4.5)
      }
      if (kind === 1) {
        paths.burners += burnersPath(centerX, centerY)
      }
      if (kind === 2) {
        paths.handles += `M${x + 8} ${y + 9}h16`
      }
    }
  }
  return paths
}

/** Gros électroménager : façade en grille (hublots, plaques et poignées). */
function ApplianceGridPattern() {
  const paths = appliancePaths()
  return (
    <>
      <path d={paths.panels} fill={LIGHT} fillOpacity="0.5" stroke={DEEP} vectorEffect={FIXED_STROKE} />
      <path d={paths.portholes} fill="none" stroke={DEEP} vectorEffect={FIXED_STROKE} />
      <path d={paths.innerRings} fill="none" stroke={DEEP} vectorEffect={FIXED_STROKE} style={lineWidth(0.4)} />
      <path d={paths.burners} fill={DEEP} />
      <path d={paths.handles} fill="none" stroke={DEEP} strokeLinecap="round" vectorEffect={FIXED_STROKE} style={lineWidth(1.4)} />
    </>
  )
}

/** Une onde horizontale d'amplitude 5 à la hauteur y, plus large que le cadre (variantes décalées). */
function wavePath(y: number): string {
  const repeatedHalfWaves = 't15 0'.repeat(12)
  return `M-40 ${y}q7.5-10 15 0${repeatedHalfWaves}`
}

/** Électronique : ondes de signal, une soutenue, une blanche en pointillé, en alternance. */
function WavesPattern() {
  let deepWaves = ''
  let lightWaves = ''
  for (let index = 0; index < 9; index += 1) {
    const y = 6 + index * 14
    if (index % 2 === 0) {
      deepWaves += wavePath(y)
    } else {
      lightWaves += wavePath(y)
    }
  }
  return (
    <>
      <path d={deepWaves} fill="none" stroke={DEEP} strokeLinecap="round" vectorEffect={FIXED_STROKE} />
      <path d={lightWaves} fill="none" stroke={LIGHT} strokeLinecap="round" strokeDasharray="0.1 6" vectorEffect={FIXED_STROKE} style={lineWidth(1.2)} />
    </>
  )
}

/** Écart entre les centres des cercles du treillis de faïence, et leur rayon. */
const FAIENCE_STEP = 24
const FAIENCE_RADIUS = 17
/** Demi-hauteur d'un pétale : là où deux cercles voisins se croisent (√(17² − 12²)). */
const PETAL_HALF = 12.04

/** Les cercles entrelacés du treillis (7 × 7, ils débordent du cadre de tous côtés). */
function faienceCirclesPath(): string {
  let path = ''
  for (let row = 0; row < 7; row += 1) {
    for (let column = 0; column < 7; column += 1) {
      const cx = -12 + column * FAIENCE_STEP
      const cy = -12 + row * FAIENCE_STEP
      path += circlePath(cx, cy, FAIENCE_RADIUS)
    }
  }
  return path
}

/** Croisements du treillis : à mi-chemin entre deux centres en diagonale. Avec `onlyEven`, un sur deux. */
function faienceKnots(onlyEven: boolean): { x: number; y: number }[] {
  const knots: { x: number; y: number }[] = []
  for (let row = 0; row < 7; row += 1) {
    for (let column = 0; column < 7; column += 1) {
      const isEven = (row + column) % 2 === 0
      if (onlyEven && !isEven) {
        continue
      }
      const x = -12 + column * FAIENCE_STEP + FAIENCE_STEP / 2
      const y = -12 + row * FAIENCE_STEP + FAIENCE_STEP / 2
      knots.push({ x, y })
    }
  }
  return knots
}

/** Pétale vertical centré sur (x, y) : la lentille commune à deux cercles voisins. */
function verticalPetalPath(x: number, y: number): string {
  const arc = `A${FAIENCE_RADIUS} ${FAIENCE_RADIUS} 0 0 1`
  return `M${x} ${y - PETAL_HALF}${arc} ${x} ${y + PETAL_HALF}${arc} ${x} ${y - PETAL_HALF}z`
}

/** Pétale horizontal centré sur (x, y). */
function horizontalPetalPath(x: number, y: number): string {
  const arc = `A${FAIENCE_RADIUS} ${FAIENCE_RADIUS} 0 0 1`
  return `M${x - PETAL_HALF} ${y}${arc} ${x + PETAL_HALF} ${y}${arc} ${x - PETAL_HALF} ${y}z`
}

/** Fleur à quatre pétales autour d'un croisement : les deux pétales verticaux et les deux horizontaux. */
function flowerPath(x: number, y: number): string {
  const half = FAIENCE_STEP / 2
  const above = verticalPetalPath(x, y - half)
  const below = verticalPetalPath(x, y + half)
  const left = horizontalPetalPath(x - half, y)
  const right = horizontalPetalPath(x + half, y)
  return above + below + left + right
}

/**
 * Vaisselle, version « points » : des cercles entrelacés qui dessinent des pétales, et un
 * point blanc à chaque croisement. Aucun cercle isolé ni rempli : on ne lit pas d'assiette.
 */
function FaiencePattern() {
  let knots = ''
  for (const knot of faienceKnots(false)) {
    knots += circlePath(knot.x, knot.y, 2.6)
  }
  return (
    <>
      <path d={faienceCirclesPath()} fill="none" stroke={DEEP} vectorEffect={FIXED_STROKE} />
      <path d={knots} fill={LIGHT} fillOpacity="0.8" stroke={DEEP} vectorEffect={FIXED_STROKE} style={lineWidth(0.6)} />
    </>
  )
}

/**
 * Vaisselle, version « fleurs » (critique 5, m54) : le même treillis, mais un croisement sur
 * deux s'épanouit en fleur blanche à quatre pétales. Le dessin change d'une tuile à l'autre,
 * là où le treillis seul restait identique après rotation ou décalage.
 */
function FaienceFlowersPattern() {
  let flowers = ''
  let hearts = ''
  for (const knot of faienceKnots(true)) {
    flowers += flowerPath(knot.x, knot.y)
    hearts += circlePath(knot.x, knot.y, 1.8)
  }
  return (
    <>
      <path d={flowers} fill={LIGHT} fillOpacity="0.75" />
      <path d={faienceCirclesPath()} fill="none" stroke={DEEP} vectorEffect={FIXED_STROKE} />
      <path d={hearts} fill={DEEP} />
    </>
  )
}

/** Hauteur d'une lame de parquet et demi-largeur d'un chevron, dans le repère 120 × 120. */
const PLANK_HEIGHT = 13
const CHEVRON_HALF_WIDTH = 20

/** Ordonnée du bord haut d'une rangée de chevrons à l'abscisse x (pointe en bas une fois sur deux). */
function chevronEdgeY(top: number, x: number): number {
  const halfWidthIndex = Math.abs(x / CHEVRON_HALF_WIDTH)
  const isPoint = halfWidthIndex % 2 === 1
  return isPoint ? top + CHEVRON_HALF_WIDTH : top
}

/** Une rangée de lames en chevrons : son contour et les joints entre les lames. */
function chevronRowPaths(top: number): { band: string; joints: string } {
  const xs: number[] = []
  for (let x = -2 * CHEVRON_HALF_WIDTH; x <= 120 + 2 * CHEVRON_HALF_WIDTH; x += CHEVRON_HALF_WIDTH) {
    xs.push(x)
  }
  let band = ''
  let joints = ''
  for (const x of xs) {
    const y = chevronEdgeY(top, x)
    band += `${band === '' ? 'M' : 'L'}${x} ${y}`
    joints += `M${x} ${y}v${PLANK_HEIGHT}`
  }
  const reversed = [...xs].reverse()
  for (const x of reversed) {
    const y = chevronEdgeY(top, x) + PLANK_HEIGHT
    band += `L${x} ${y}`
  }
  return { band: band + 'z', joints }
}

/** Meubles : parquet en chevrons, une rangée de lames sur deux éclaircie. */
function ChevronParquetPattern() {
  let lightBands = ''
  let plainBands = ''
  let joints = ''
  for (let index = 0; index < 12; index += 1) {
    const top = -20 + index * PLANK_HEIGHT
    const paths = chevronRowPaths(top)
    if (index % 2 === 0) {
      lightBands += paths.band
    } else {
      plainBands += paths.band
    }
    joints += paths.joints
  }
  return (
    <g stroke={DEEP} strokeLinejoin="round">
      <path d={lightBands} fill={LIGHT} fillOpacity="0.45" vectorEffect={FIXED_STROKE} />
      <path d={plainBands} fill="none" vectorEffect={FIXED_STROKE} />
      <path d={joints} fill="none" vectorEffect={FIXED_STROKE} />
    </g>
  )
}

/**
 * Bébé : écailles douces (festons superposés), une rangée sur trois éclaircie. Une rangée est
 * un seul chemin ; les rangées restent séparées, car chacune recouvre le bas de la précédente.
 */
function ScallopsPattern() {
  const rows: ReactNode[] = []
  for (let row = 0; row < 14; row += 1) {
    const isOddRow = row % 2 === 1
    const offset = isOddRow ? 12 : 0
    const isLightRow = row % 3 === 0
    const fill = isLightRow ? 'var(--pattern-light)' : 'var(--pattern-base)'
    const cy = -8 + row * 10
    let scales = ''
    for (let column = 0; column < 9; column += 1) {
      const cx = -24 + offset + column * 24
      scales += circlePath(cx, cy, 12)
    }
    rows.push(<path key={row} d={scales} fill={fill} stroke={DEEP} vectorEffect={FIXED_STROKE} />)
  }
  return <>{rows}</>
}

/** Famille inconnue : bandes d'adhésif en diagonale. */
function TapePattern() {
  let bands = ''
  for (let index = 0; index < 14; index += 1) {
    const start = -140 + index * 22
    bands += `M${start} 140L${start + 160} -20`
  }
  return <path d={bands} fill="none" stroke={DEEP} vectorEffect={FIXED_STROKE} style={lineWidth(1.2)} />
}

const PATTERNS: Record<PatternShape, () => ReactNode> = {
  VEL: SpokesPattern,
  GEM: ApplianceGridPattern,
  ELE: WavesPattern,
  VAI: FaiencePattern,
  'VAI-FLEURS': FaienceFlowersPattern,
  MEU: ChevronParquetPattern,
  BEB: ScallopsPattern,
  UNKNOWN: TapePattern,
}

/**
 * SVG invisible qui porte toutes les définitions : formes des motifs et voiles sable.
 * Il ne doit être monté qu'une fois (identifiants uniques). Il reste « affiché » à taille nulle :
 * un SVG en display: none ne fournit pas toujours ses dégradés aux autres SVG.
 */
export function FamilyPatternDefs() {
  return (
    <svg aria-hidden="true" focusable="false" width="0" height="0" className="pointer-events-none absolute size-0 overflow-hidden">
      <defs>
        {PATTERN_SHAPES.map((shape) => {
          const Pattern = PATTERNS[shape]
          return (
            <g key={shape} id={patternShapeId(shape)}>
              <Pattern />
            </g>
          )
        })}
        {/* Voiles : une lumière blanche au centre, transparente sur les bords. Blanche et non
            plus sable : elle éclaircit la teinte de chaque famille sans la ternir. */}
        {VEIL_CENTERS.map((center, index) => (
          <radialGradient key={index} id={veilId(index)} cx={center.cx} cy={center.cy} r="0.5">
            <stop offset="0" stopColor="var(--color-surface)" stopOpacity="0.6" />
            <stop offset="0.55" stopColor="var(--color-surface)" stopOpacity="0.3" />
            <stop offset="1" stopColor="var(--color-surface)" stopOpacity="0" />
          </radialGradient>
        ))}
      </defs>
    </svg>
  )
}
