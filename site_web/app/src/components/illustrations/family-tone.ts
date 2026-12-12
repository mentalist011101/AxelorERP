import { families, familyName } from '../../data/catalogue'
import { resolveFamilyKey, type FamilyKey } from '../../data/family-key'

// Teinte d'accent de chaque famille (RETOURS.md, 2026-12-10 : « un peu plus de couleur »).
// Le fond du site reste clair et la terre cuite reste réservée aux actions (commander) ;
// chaque famille a sa couleur sur sa tuile, son badge, ses motifs et le fond de ses visuels.
// Les jetons sont dans styles/index.css (--color-fam-*) ; contrastes calculés dans
// docs/inspiration.md, section 6.
// Les classes sont écrites en entier (jamais assemblées) pour que Tailwind les trouve.

export type FamilyTone = {
  /** Fond clair de la famille : tuile, badge, fond des visuels. */
  background: string
  /** Texte dans la couleur de la famille (AA sur le fond clair, le sable et le blanc). */
  text: string
  /** Aplat dans la couleur de la famille (pastille du badge). */
  solid: string
  /** Même aplat, au survol de la tuile parente (classe « group ») : flèche des tuiles. */
  groupHoverSolid: string
  /** Variables des motifs : --pattern-base (fond) et --pattern-deep (teinte soutenue). */
  patternColor: string
  /** Disque décoratif des dessins, dans la teinte soutenue de la famille. */
  disc: string
}

const TONES: Record<FamilyKey, FamilyTone> = {
  VEL: {
    background: 'bg-fam-vel-tint',
    text: 'text-fam-vel',
    solid: 'bg-fam-vel',
    groupHoverSolid: 'group-hover:bg-fam-vel',
    patternColor: '[--pattern-base:var(--color-fam-vel-tint)] [--pattern-deep:var(--color-fam-vel-deep)]',
    disc: '[--color-disc:var(--color-fam-vel-deep)]',
  },
  GEM: {
    background: 'bg-fam-gem-tint',
    text: 'text-fam-gem',
    solid: 'bg-fam-gem',
    groupHoverSolid: 'group-hover:bg-fam-gem',
    patternColor: '[--pattern-base:var(--color-fam-gem-tint)] [--pattern-deep:var(--color-fam-gem-deep)]',
    disc: '[--color-disc:var(--color-fam-gem-deep)]',
  },
  ELE: {
    background: 'bg-fam-ele-tint',
    text: 'text-fam-ele',
    solid: 'bg-fam-ele',
    groupHoverSolid: 'group-hover:bg-fam-ele',
    patternColor: '[--pattern-base:var(--color-fam-ele-tint)] [--pattern-deep:var(--color-fam-ele-deep)]',
    disc: '[--color-disc:var(--color-fam-ele-deep)]',
  },
  VAI: {
    background: 'bg-fam-vai-tint',
    text: 'text-fam-vai',
    solid: 'bg-fam-vai',
    groupHoverSolid: 'group-hover:bg-fam-vai',
    patternColor: '[--pattern-base:var(--color-fam-vai-tint)] [--pattern-deep:var(--color-fam-vai-deep)]',
    disc: '[--color-disc:var(--color-fam-vai-deep)]',
  },
  MEU: {
    background: 'bg-fam-meu-tint',
    text: 'text-fam-meu',
    solid: 'bg-fam-meu',
    groupHoverSolid: 'group-hover:bg-fam-meu',
    patternColor: '[--pattern-base:var(--color-fam-meu-tint)] [--pattern-deep:var(--color-fam-meu-deep)]',
    disc: '[--color-disc:var(--color-fam-meu-deep)]',
  },
  BEB: {
    background: 'bg-fam-beb-tint',
    text: 'text-fam-beb',
    solid: 'bg-fam-beb',
    groupHoverSolid: 'group-hover:bg-fam-beb',
    patternColor: '[--pattern-base:var(--color-fam-beb-tint)] [--pattern-deep:var(--color-fam-beb-deep)]',
    disc: '[--color-disc:var(--color-fam-beb-deep)]',
  },
}

/** Ordre de repli, pour une famille que le site ne reconnaît pas (code et nom inconnus). */
const FALLBACK_ORDER: FamilyKey[] = ['VEL', 'GEM', 'ELE', 'VAI', 'MEU', 'BEB']

/** Ton neutre, pour un article dont la famille n'est pas dans le catalogue. */
const DEFAULT_TONE: FamilyTone = {
  background: 'bg-surface-muted',
  text: 'text-ink-muted',
  solid: 'bg-ink-muted',
  groupHoverSolid: 'group-hover:bg-ink',
  patternColor: '[--pattern-base:var(--color-surface-muted)] [--pattern-deep:var(--color-disc)]',
  disc: '',
}

/**
 * Ton de la famille : d'après la famille reconnue (VEL, GEM…), sinon d'après sa place
 * dans le catalogue, pour qu'une famille inconnue ait quand même sa couleur.
 */
export function familyTone(familyCode: string): FamilyTone {
  const familyKey = resolveFamilyKey(familyCode, familyName(familyCode))
  if (familyKey !== null) {
    return TONES[familyKey]
  }
  const index = families.findIndex((family) => family.code === familyCode)
  if (index === -1) {
    return DEFAULT_TONE
  }
  const fallbackKey = FALLBACK_ORDER[index % FALLBACK_ORDER.length] ?? 'VEL'
  return TONES[fallbackKey]
}

/** Classe de fond (Tailwind) de la famille. */
export function familyBackground(familyCode: string): string {
  const tone = familyTone(familyCode)
  return tone.background
}
