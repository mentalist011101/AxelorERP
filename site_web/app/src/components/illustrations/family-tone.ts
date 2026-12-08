import { families } from '../../data/catalogue'

// Couleurs propres à chaque famille : le fond de sa tuile sur l'accueil, et le même fond
// avec un motif d'une teinte plus soutenue sur le visuel d'un article sans dessin précis.
// Le client fait ainsi le lien entre la tuile et les articles de la famille.

type FamilyTone = {
  /** Classe de fond (Tailwind). */
  background: string
  /** Classes qui fixent --pattern-base (le fond) et --pattern-deep (la teinte soutenue des motifs). */
  patternColor: string
}

/** Tons des familles, dans l'ordre du catalogue : six teintes chaudes et neutres de la charte. */
const FAMILY_TONES: FamilyTone[] = [
  { background: 'bg-tile-clay', patternColor: '[--pattern-base:var(--color-tile-clay)] [--pattern-deep:var(--color-tile-clay-deep)]' },
  { background: 'bg-tile-sand', patternColor: '[--pattern-base:var(--color-tile-sand)] [--pattern-deep:var(--color-tile-sand-deep)]' },
  { background: 'bg-tile-stone', patternColor: '[--pattern-base:var(--color-tile-stone)] [--pattern-deep:var(--color-tile-stone-deep)]' },
  { background: 'bg-tile-ochre', patternColor: '[--pattern-base:var(--color-tile-ochre)] [--pattern-deep:var(--color-tile-ochre-deep)]' },
  { background: 'bg-tile-sage', patternColor: '[--pattern-base:var(--color-tile-sage)] [--pattern-deep:var(--color-tile-sage-deep)]' },
  { background: 'bg-tile-rose', patternColor: '[--pattern-base:var(--color-tile-rose)] [--pattern-deep:var(--color-tile-rose-deep)]' },
]

/** Ton par défaut, pour un article dont la famille n'est pas dans la liste. */
const DEFAULT_TONE: FamilyTone = {
  background: 'bg-surface-muted',
  patternColor: '[--pattern-base:var(--color-surface-muted)] [--pattern-deep:var(--color-disc)]',
}

/** Ton de la famille, d'après sa place dans le catalogue. */
export function familyTone(familyCode: string): FamilyTone {
  const index = families.findIndex((family) => family.code === familyCode)
  if (index === -1) {
    return DEFAULT_TONE
  }
  const position = index % FAMILY_TONES.length
  return FAMILY_TONES[position] ?? DEFAULT_TONE
}

/** Classe de fond (Tailwind) de la famille. */
export function familyBackground(familyCode: string): string {
  const tone = familyTone(familyCode)
  return tone.background
}
