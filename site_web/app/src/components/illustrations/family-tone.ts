import { families } from '../../data/catalogue'

// Couleur de fond propre à chaque famille : la même sur la tuile de l'accueil et sur le
// visuel neutre d'un article de cette famille, pour que le client fasse le lien.

/** Fonds des familles, dans l'ordre du catalogue : six teintes chaudes et neutres de la charte. */
const FAMILY_BACKGROUNDS = [
  'bg-tile-clay',
  'bg-tile-sand',
  'bg-tile-stone',
  'bg-tile-ochre',
  'bg-tile-sage',
  'bg-tile-rose',
]

/** Fond par défaut, pour un article dont la famille n'est pas dans la liste. */
const DEFAULT_BACKGROUND = 'bg-surface-muted'

/** Classe de fond (Tailwind) de la famille, d'après sa place dans le catalogue. */
export function familyBackground(familyCode: string): string {
  const index = families.findIndex((family) => family.code === familyCode)
  if (index === -1) {
    return DEFAULT_BACKGROUND
  }
  const position = index % FAMILY_BACKGROUNDS.length
  return FAMILY_BACKGROUNDS[position] ?? DEFAULT_BACKGROUND
}
