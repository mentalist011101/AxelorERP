import { resolveFamilyKey } from '../../data/family-key'
import { familyTone } from './family-tone'
import { patternShapeId, veilId, type PatternShape } from './pattern-ids'

// Visuel d'un article sans photo ni dessin précis (critique 3, m41) : une composition
// géométrique propre à sa famille, ton sur ton dans la couleur de sa tuile d'accueil.
// Elle ne montre aucun objet et aucun texte : le nom de la famille est déjà écrit sous le
// visuel. Les formes sont définies une seule fois dans la page (FamilyPatternDefs) ; la carte
// ne pose que trois éléments : son SVG, un <use> qui recopie la forme, et le voile sable
// (critique 5, M10).
// Pour éviter l'effet papier peint dans une rangée d'articles de la même famille, chaque
// article reçoit une variante tirée de son code : orientation, échelle, décalage et position
// du voile (critique 4, m50). La faïence, symétrique, a ses propres variantes : deux dessins
// (points ou fleurs), trois échelles et quatre positions du voile (critique 5, m54).

type Variant = {
  /** Forme utilisée : celle de la famille, sauf la faïence « à fleurs ». */
  flowers: boolean
  /** Rotation du motif autour du centre, en degrés (quart de tour, ou 45° pour la faïence). */
  rotation: number
  /** Agrandissement autour du centre (1 = taille normale ; au-delà, le motif déborde encore). */
  zoom: number
  /** Décalage du motif (au plus 12 : chaque motif déborde du cadre d'au moins autant). */
  shiftX: number
  shiftY: number
  /** Numéro du voile sable (pattern-ids.ts, VEIL_CENTERS). */
  veil: number
}

/** Huit variantes pour les motifs orientés : quatre orientations, deux échelles, des décalages. */
const VARIANTS: Variant[] = [
  { flowers: false, rotation: 0, zoom: 1, shiftX: 0, shiftY: 0, veil: 0 },
  { flowers: false, rotation: 90, zoom: 1.4, shiftX: 12, shiftY: 0, veil: 1 },
  { flowers: false, rotation: 180, zoom: 1, shiftX: 12, shiftY: 12, veil: 2 },
  { flowers: false, rotation: 270, zoom: 1.4, shiftX: 0, shiftY: 12, veil: 3 },
  { flowers: false, rotation: 90, zoom: 1, shiftX: 0, shiftY: 12, veil: 0 },
  { flowers: false, rotation: 0, zoom: 1.4, shiftX: -12, shiftY: 0, veil: 2 },
  { flowers: false, rotation: 270, zoom: 1, shiftX: 12, shiftY: 0, veil: 1 },
  { flowers: false, rotation: 180, zoom: 1.4, shiftX: 0, shiftY: -12, veil: 3 },
]

/**
 * Six variantes de la faïence : deux articles qui se suivent dans le catalogue (codes
 * consécutifs) n'ont jamais la même. Le dessin (points ou fleurs), l'orientation (droite ou
 * en biais à 45°), l'échelle ou le voile change à chaque fois. Sans décalage en biais : le
 * treillis déborde du cadre d'assez pour couvrir ses coins une fois tourné, pas davantage.
 */
const FAIENCE_VARIANTS: Variant[] = [
  { flowers: false, rotation: 0, zoom: 1, shiftX: 0, shiftY: 0, veil: 0 },
  { flowers: true, rotation: 45, zoom: 1.35, shiftX: 0, shiftY: 0, veil: 1 },
  { flowers: false, rotation: 0, zoom: 1.7, shiftX: 0, shiftY: 0, veil: 2 },
  { flowers: true, rotation: 0, zoom: 1, shiftX: 0, shiftY: 0, veil: 3 },
  { flowers: false, rotation: 45, zoom: 1.35, shiftX: 0, shiftY: 0, veil: 1 },
  { flowers: true, rotation: 0, zoom: 1.7, shiftX: 0, shiftY: 0, veil: 2 },
]

const DEFAULT_VARIANT: Variant = { flowers: false, rotation: 0, zoom: 1, shiftX: 0, shiftY: 0, veil: 0 }

/** Numéro tiré du code de l'article : toujours le même pour un article donné. */
function codeHash(seed: string): number {
  let hash = 0
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) % 100003
  }
  return hash
}

/** Variante de l'article, dans la liste propre à sa forme. */
function pickVariant(seed: string, isFaience: boolean): Variant {
  const hash = codeHash(seed)
  const list = isFaience ? FAIENCE_VARIANTS : VARIANTS
  const index = hash % list.length
  return list[index] ?? DEFAULT_VARIANT
}

/** Transformation SVG d'une variante : agrandir autour du centre (60, 60), décaler, puis tourner. */
function variantTransform(variant: Variant): string {
  const rotate = `rotate(${variant.rotation} 60 60)`
  const shift = `translate(${variant.shiftX} ${variant.shiftY})`
  const zoomOrigin = 60 - 60 * variant.zoom
  const zoom = `translate(${zoomOrigin} ${zoomOrigin}) scale(${variant.zoom})`
  return `${rotate} ${shift} ${zoom}`
}

/** Forme à recopier : celle de la famille, la faïence à fleurs, ou l'adhésif si la famille est inconnue. */
function shapeFor(familyCode: string, familyName: string, variant: Variant): PatternShape {
  const familyKey = resolveFamilyKey(familyCode, familyName)
  if (familyKey === null) {
    return 'UNKNOWN'
  }
  if (familyKey === 'VAI' && variant.flowers) {
    return 'VAI-FLEURS'
  }
  return familyKey
}

/** Teinte claire (--pattern-light) : le fond de la famille mêlé de blanc, pour les écailles. */
const LIGHT_TINT = '[--pattern-light:color-mix(in_srgb,var(--color-surface)_55%,var(--pattern-base))]'

type Props = {
  familyCode: string
  familyName: string
  /** Code de l'article : choisit la variante du motif. */
  seed: string
  className?: string
}

export function FamilyPattern({ familyCode, familyName, seed, className = '' }: Props) {
  const tone = familyTone(familyCode)
  const isFaience = resolveFamilyKey(familyCode, familyName) === 'VAI'
  const variant = pickVariant(seed, isFaience)
  const shape = shapeFor(familyCode, familyName, variant)

  return (
    <svg
      viewBox="0 0 120 120"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
      className={`line-art ${tone.background} ${tone.patternColor} ${LIGHT_TINT} ${className}`}
      style={{ strokeWidth: 'calc(var(--line-art-width, 2.5px) * 0.6)' }}
    >
      <use href={`#${patternShapeId(shape)}`} transform={variantTransform(variant)} />
      <rect x="-20" y="-20" width="160" height="160" fill={`url(#${veilId(variant.veil)})`} />
    </svg>
  )
}
