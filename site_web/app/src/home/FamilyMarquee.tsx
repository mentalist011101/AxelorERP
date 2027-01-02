import { useState } from 'react'
import { PauseIcon, PlayIcon } from '../components/icons'
import { familyTone } from '../components/illustrations/family-tone'
import { families, type Family } from '../data/catalogue'

// Bandeau défilant des familles, sous l'en-tête de l'accueil (RETOURS.md, 2026-12-10 :
// « du mouvement, sans alourdir »). Animation CSS seule (transform, aucune bibliothèque) :
// - décoratif (aria-hidden) : les mêmes familles sont juste en dessous, en tuiles cliquables ;
// - un bouton rond de 44 px l'arrête et le relance (WCAG 2.2.2 : tout mouvement de plus de
//   5 s s'arrête). Pictogramme seul et nom accessible fixe, avec aria-pressed : sur téléphone,
//   l'ancien bouton texte couvrait près de la moitié de la bande (critique 7, M11) ;
// - les bords du bandeau s'estompent : les pastilles glissent sous le bouton sans coupure nette ;
// - le survol le met en pause, pour lire un nom ;
// - « réduire les animations » : le bandeau est immobile et le bouton disparaît.
// Le bandeau contient deux copies identiques et défile de la moitié de sa largeur : à la fin
// d'un tour, la seconde copie est exactement à la place de la première, sans saut.

/** Assez de noms par copie pour couvrir un grand écran (12 pastilles, environ 2 000 px). */
const MIN_CHIPS_PER_COPY = 12

/** Familles répétées autant de fois que nécessaire pour remplir une copie du bandeau. */
function repeatedFamilies(): Family[] {
  const repeatCount = Math.ceil(MIN_CHIPS_PER_COPY / families.length)
  const list: Family[] = []
  for (let round = 0; round < repeatCount; round += 1) {
    list.push(...families)
  }
  return list
}

function FamilyChips({ list }: { list: Family[] }) {
  return (
    <ul className="flex shrink-0 gap-3 pr-3">
      {list.map((family, index) => {
        const tone = familyTone(family.code)
        return (
          <li
            key={`${family.code}-${index}`}
            className={`flex items-center gap-2 rounded-full px-4 py-2 font-display text-base font-bold whitespace-nowrap sm:text-lg ${tone.background} ${tone.text}`}
          >
            <span className={`size-2.5 rounded-full ${tone.solid}`} />
            {family.name}
          </li>
        )
      })}
    </ul>
  )
}

/**
 * Fondu des deux bords : 24 px à gauche, 88 px à droite (le bouton de 44 px et sa marge).
 * Avec « réduire les animations », le bouton est masqué et le fondu droit est réduit.
 */
const EDGE_FADE =
  '[mask-image:linear-gradient(to_right,transparent,black_24px,black_calc(100%-88px),transparent_calc(100%-24px))] motion-reduce:[mask-image:linear-gradient(to_right,transparent,black_24px,black_calc(100%-24px),transparent)]'

const PAUSE_BUTTON =
  'absolute top-1/2 right-2 grid size-11 -translate-y-1/2 place-items-center rounded-full border border-line-strong bg-surface text-ink hover:bg-surface-muted motion-reduce:hidden sm:right-4'

export function FamilyMarquee() {
  const [isPaused, setIsPaused] = useState(false)
  if (families.length < 2) {
    return null
  }
  const list = repeatedFamilies()
  const pauseClass = isPaused ? '[animation-play-state:paused]' : 'hover:[animation-play-state:paused]'
  return (
    <div className="relative border-y border-line bg-surface py-3">
      <div className={`overflow-hidden ${EDGE_FADE}`}>
        <div aria-hidden="true" className={`flex w-max animate-marquee ${pauseClass}`}>
          <FamilyChips list={list} />
          <FamilyChips list={list} />
        </div>
      </div>
      <button
        type="button"
        onClick={() => setIsPaused(!isPaused)}
        aria-pressed={isPaused}
        aria-label="Arrêter le défilement des familles"
        className={PAUSE_BUTTON}
      >
        {isPaused ? <PlayIcon className="ml-0.5 size-5" /> : <PauseIcon className="size-5" />}
      </button>
    </div>
  )
}
