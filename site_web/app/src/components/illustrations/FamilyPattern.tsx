import { useId, type ReactNode } from 'react'
import { resolveFamilyKey, type FamilyKey } from '../../data/family-key'
import { familyTone } from './family-tone'
import { lineWidth } from './line-art'

// Visuel d'un article sans photo ni dessin précis (critique 3, m41) : une composition
// géométrique propre à sa famille, ton sur ton dans la couleur de sa tuile d'accueil.
// Elle ne montre aucun objet et aucun texte : le nom de la famille est déjà écrit sous le
// visuel. Chaque motif est tiré des formes de la famille, comme le papier d'emballage
// d'un grand magasin :
// - vélos : rayons et cercles, en éventail depuis un coin ;
// - gros électroménager : façade en grille, hublots et plaques ;
// - électronique : ondes de signal ;
// - vaisselle : treillis de faïence (cercles entrelacés), sans assiette reconnaissable
//   (critique 4, m50 : un égouttoir ne doit pas sembler vendu avec des assiettes) ;
// - meubles : parquet en chevrons ;
// - bébé : écailles douces, comme des festons superposés ;
// - famille inconnue : bandes d'adhésif de colis.
// Repère 120 × 120 recadré au besoin (fiche en 4:3) ; trait fin fixé en pixels d'écran
// (line-art), comme les dessins. Trois teintes seulement : le fond de la famille
// (--pattern-base), sa teinte soutenue (--pattern-deep) et le blanc.
// Pour éviter l'effet papier peint dans une rangée d'articles de la même famille, chaque
// article reçoit une variante (rotation et échelle) tirée de son code, et le motif s'estompe
// vers le centre, dans le sable des dessins (critique 4, m50).

type PatternKey = FamilyKey | 'UNKNOWN'

const DEEP = 'var(--pattern-deep)'
const DEFAULT_VARIANT = { rotation: 0, zoom: 1, shiftX: 0, shiftY: 0 }
const LIGHT = 'var(--color-surface)'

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
  return (
    <>
      <g fill="none" stroke={DEEP}>
        <circle cx="120" cy="120" r="104" />
        <circle cx="120" cy="120" r="96" style={lineWidth(0.4)} strokeDasharray="2 5" />
        <circle cx="120" cy="120" r="62" />
        <path d={raysPath(120, 120, 22, 96, 180, 270, 13)} style={lineWidth(0.4)} />
      </g>
      <circle cx="120" cy="120" r="22" fill={LIGHT} fillOpacity="0.7" stroke={DEEP} />
      <circle cx="26" cy="28" r="12" fill="none" stroke={DEEP} />
      <circle cx="26" cy="28" r="3" fill={DEEP} />
    </>
  )
}

/** Quatre feux d'une plaque de cuisson, centrés sur (cx, cy). */
function Burners({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g fill={DEEP}>
      <circle cx={cx - 6} cy={cy - 6} r="3.2" />
      <circle cx={cx + 6} cy={cy - 6} r="3.2" />
      <circle cx={cx - 6} cy={cy + 6} r="3.2" />
      <circle cx={cx + 6} cy={cy + 6} r="3.2" />
    </g>
  )
}

/**
 * Gros électroménager : façade de 5 × 5 panneaux (hublots, plaques et poignées), qui déborde
 * du cadre de la même quantité de chaque côté : le recadrage de la fiche (4:3) reste symétrique
 * et les variantes décalées restent couvertes.
 */
function ApplianceGridPattern() {
  const panels: ReactNode[] = []
  for (let row = 0; row < 5; row += 1) {
    for (let column = 0; column < 5; column += 1) {
      const x = -28 + column * 36
      const y = -28 + row * 36
      const centerX = x + 16
      const centerY = y + 16
      const kind = (row + column) % 3
      panels.push(
        <g key={`${row}-${column}`}>
          <rect x={x} y={y} width="32" height="32" rx="7" fill={LIGHT} fillOpacity="0.5" stroke={DEEP} />
          {kind === 0 ? <circle cx={centerX} cy={centerY} r="9" fill="none" stroke={DEEP} /> : null}
          {kind === 0 ? <circle cx={centerX} cy={centerY} r="4.5" fill="none" stroke={DEEP} style={lineWidth(0.4)} /> : null}
          {kind === 1 ? <Burners cx={centerX} cy={centerY} /> : null}
          {kind === 2 ? <path d={`M${x + 8} ${y + 9}h16`} stroke={DEEP} strokeLinecap="round" style={lineWidth(1.4)} /> : null}
        </g>,
      )
    }
  }
  return <>{panels}</>
}

/** Une onde horizontale d'amplitude 5 à la hauteur y, plus large que le cadre (variantes décalées). */
function wavePath(y: number): string {
  const repeatedHalfWaves = 't15 0'.repeat(12)
  return `M-40 ${y}q7.5-10 15 0${repeatedHalfWaves}`
}

/** Électronique : ondes de signal, une soutenue, une blanche en pointillé, en alternance. */
function WavesPattern() {
  const waves: ReactNode[] = []
  for (let index = 0; index < 9; index += 1) {
    const y = 6 + index * 14
    const isDeep = index % 2 === 0
    waves.push(
      <path
        key={index}
        d={wavePath(y)}
        fill="none"
        stroke={isDeep ? DEEP : LIGHT}
        strokeLinecap="round"
        strokeDasharray={isDeep ? undefined : '0.1 6'}
        style={isDeep ? undefined : lineWidth(1.2)}
      />,
    )
  }
  return <>{waves}</>
}

/** Écart entre les centres des cercles du treillis de faïence, et leur rayon. */
const FAIENCE_STEP = 24
const FAIENCE_RADIUS = 17

/**
 * Vaisselle : treillis de faïence. Des cercles entrelacés (rayon 17, centres tous les 24) se
 * touchent en diagonale et dessinent des pétales ; un point marque chaque croisement.
 * Aucun cercle n'est isolé ni rempli : on ne lit pas d'assiette (critique 4, m50).
 */
function FaiencePattern() {
  const circles: ReactNode[] = []
  const knots: ReactNode[] = []
  for (let row = 0; row < 7; row += 1) {
    for (let column = 0; column < 7; column += 1) {
      const cx = -12 + column * FAIENCE_STEP
      const cy = -12 + row * FAIENCE_STEP
      circles.push(<circle key={`c${row}-${column}`} cx={cx} cy={cy} r={FAIENCE_RADIUS} />)
      // Croisement de quatre cercles, à mi-chemin entre deux centres en diagonale.
      const knotX = cx + FAIENCE_STEP / 2
      const knotY = cy + FAIENCE_STEP / 2
      knots.push(<circle key={`k${row}-${column}`} cx={knotX} cy={knotY} r="2.6" />)
    }
  }
  return (
    <>
      <g fill="none" stroke={DEEP}>
        {circles}
      </g>
      <g fill={LIGHT} fillOpacity="0.8" stroke={DEEP} style={lineWidth(0.6)}>
        {knots}
      </g>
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
  const rows: ReactNode[] = []
  for (let index = 0; index < 12; index += 1) {
    const top = -20 + index * PLANK_HEIGHT
    const paths = chevronRowPaths(top)
    const isLight = index % 2 === 0
    rows.push(
      <g key={index} stroke={DEEP} strokeLinejoin="round">
        <path d={paths.band} fill={isLight ? LIGHT : 'none'} fillOpacity="0.45" />
        <path d={paths.joints} fill="none" />
      </g>,
    )
  }
  return <>{rows}</>
}

/** Bébé : écailles douces (festons superposés), une rangée sur trois éclaircie. */
function ScallopsPattern() {
  const scales: ReactNode[] = []
  for (let row = 0; row < 14; row += 1) {
    const isOddRow = row % 2 === 1
    const offset = isOddRow ? 12 : 0
    const isLightRow = row % 3 === 0
    const fill = isLightRow ? 'var(--pattern-light)' : 'var(--pattern-base)'
    for (let column = 0; column < 9; column += 1) {
      const cx = -24 + offset + column * 24
      const cy = -8 + row * 10
      scales.push(<circle key={`${row}-${column}`} cx={cx} cy={cy} r="12" fill={fill} stroke={DEEP} />)
    }
  }
  return <>{scales}</>
}

/** Famille inconnue : bandes d'adhésif en diagonale. */
function TapePattern() {
  const bands: ReactNode[] = []
  for (let index = 0; index < 14; index += 1) {
    const start = -140 + index * 22
    bands.push(<path key={index} d={`M${start} 140L${start + 160} -20`} stroke={DEEP} style={lineWidth(1.2)} />)
  }
  return <>{bands}</>
}

const PATTERNS: Record<PatternKey, () => ReactNode> = {
  VEL: SpokesPattern,
  GEM: ApplianceGridPattern,
  ELE: WavesPattern,
  VAI: FaiencePattern,
  MEU: ChevronParquetPattern,
  BEB: ScallopsPattern,
  UNKNOWN: TapePattern,
}

/** Teinte claire (--pattern-light) : le fond de la famille mêlé de blanc, pour les écailles. */
const LIGHT_TINT = '[--pattern-light:color-mix(in_srgb,var(--color-surface)_55%,var(--pattern-base))]'

type Variant = {
  /** Rotation du motif autour du centre, en degrés (quart de tour : le cadre reste couvert). */
  rotation: number
  /** Agrandissement autour du centre (1 = taille normale ; au-delà, le motif déborde encore). */
  zoom: number
  /** Décalage du motif (au plus 12 : chaque motif déborde du cadre d'au moins autant). */
  shiftX: number
  shiftY: number
}

/**
 * Huit variantes : quatre orientations, deux échelles et un décalage d'une demi-maille
 * (utile pour les motifs symétriques, comme la faïence, qu'une rotation ne change pas).
 */
const VARIANTS: Variant[] = [
  { rotation: 0, zoom: 1, shiftX: 0, shiftY: 0 },
  { rotation: 90, zoom: 1.4, shiftX: 12, shiftY: 0 },
  { rotation: 180, zoom: 1, shiftX: 12, shiftY: 12 },
  { rotation: 270, zoom: 1.4, shiftX: 0, shiftY: 12 },
  { rotation: 90, zoom: 1, shiftX: 0, shiftY: 12 },
  { rotation: 0, zoom: 1.4, shiftX: -12, shiftY: 0 },
  { rotation: 270, zoom: 1, shiftX: 12, shiftY: 0 },
  { rotation: 180, zoom: 1.4, shiftX: 0, shiftY: -12 },
]

/** Numéro de variante tiré du code de l'article : toujours le même pour un article donné. */
function variantIndex(seed: string): number {
  let hash = 0
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) % 100003
  }
  return hash % VARIANTS.length
}

/** Transformation SVG d'une variante : agrandir autour du centre (60, 60), décaler, puis tourner. */
function variantTransform(variant: Variant): string {
  const rotate = `rotate(${variant.rotation} 60 60)`
  const shift = `translate(${variant.shiftX} ${variant.shiftY})`
  const zoomOrigin = 60 - 60 * variant.zoom
  const zoom = `translate(${zoomOrigin} ${zoomOrigin}) scale(${variant.zoom})`
  return `${rotate} ${shift} ${zoom}`
}

type Props = {
  familyCode: string
  familyName: string
  /** Code de l'article : choisit la variante du motif. */
  seed: string
  className?: string
}

export function FamilyPattern({ familyCode, familyName, seed, className = '' }: Props) {
  const fadeId = useId()
  const tone = familyTone(familyCode)
  const familyKey = resolveFamilyKey(familyCode, familyName)
  const Pattern = PATTERNS[familyKey ?? 'UNKNOWN']
  const variant = VARIANTS[variantIndex(seed)] ?? DEFAULT_VARIANT

  return (
    <svg
      viewBox="0 0 120 120"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
      className={`line-art ${tone.background} ${tone.patternColor} ${LIGHT_TINT} ${className}`}
      style={{ strokeWidth: 'calc(var(--line-art-width, 2.5px) * 0.6)' }}
    >
      <defs>
        {/* Voile du centre : le sable des cartes dessinées, transparent sur les bords. */}
        <radialGradient id={fadeId}>
          <stop offset="0" stopColor="var(--color-surface-muted)" stopOpacity="0.8" />
          <stop offset="0.55" stopColor="var(--color-surface-muted)" stopOpacity="0.45" />
          <stop offset="1" stopColor="var(--color-surface-muted)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g transform={variantTransform(variant)}>
        <Pattern />
      </g>
      <rect x="-20" y="-20" width="160" height="160" fill={`url(#${fadeId})`} />
    </svg>
  )
}
