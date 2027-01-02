import type { FamilyKey } from '../../data/family-key'

// Identifiants des motifs de familles, définis UNE seule fois dans la page
// (FamilyPatternDefs, monté une fois dans App.tsx) et réutilisés par chaque carte avec
// <use href="#…"> (critique 5, M10). Une carte à motif ne compte plus que 3 nœuds SVG,
// au lieu de 90 à 150 quand chaque carte redessinait tout son motif.

/** Forme d'un motif : une par famille, plus une seconde faïence « à fleurs » (critique 5, m54). */
export type PatternShape = FamilyKey | 'VAI-FLEURS' | 'UNKNOWN'

export const PATTERN_SHAPES: PatternShape[] = ['VEL', 'GEM', 'ELE', 'VAI', 'VAI-FLEURS', 'MEU', 'BEB', 'UNKNOWN']

/** Identifiant de la forme dans le SVG de définitions : « dlec-motif-VEL ». */
export function patternShapeId(shape: PatternShape): string {
  return `dlec-motif-${shape}`
}

/** Centres possibles du voile sable (en fraction du cadre) : il ne tombe pas toujours au milieu. */
export const VEIL_CENTERS: { cx: number; cy: number }[] = [
  { cx: 0.5, cy: 0.5 },
  { cx: 0.36, cy: 0.38 },
  { cx: 0.64, cy: 0.62 },
  { cx: 0.38, cy: 0.64 },
]

/** Identifiant du voile numéro `index` : « dlec-voile-2 ». */
export function veilId(index: number): string {
  return `dlec-voile-${index}`
}
