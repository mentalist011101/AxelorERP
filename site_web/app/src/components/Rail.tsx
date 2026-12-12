import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowRightIcon, ChevronLeftIcon } from './icons'

// Rangée horizontale qui défile (articles, vidéos) (RETOURS.md, 2026-12-10, idée Nike) :
// - au doigt, avec accroche des cartes (scroll-snap) : la carte suivante dépasse au bord,
//   ce qui montre qu'il y en a d'autres ;
// - au clavier et à la souris, avec deux boutons « précédent » et « suivant ». Ils restent
//   focalisables en bout de rangée (aria-disabled) pour que le focus ne se perde pas.
// Avec « réduire les animations », le défilement des boutons est instantané.

type Props = {
  /** Nom accessible du bouton de gauche (« Articles précédents »). */
  previousLabel: string
  /** Nom accessible du bouton de droite (« Articles suivants »). */
  nextLabel: string
  /** Éléments <li> de la rangée (cartes). */
  children: ReactNode
  /**
   * Débord de la rangée jusqu'au bord de l'écran, dès 1024 px : des deux côtés (par défaut),
   * ou à droite seulement, quand une colonne de texte est à sa gauche (« Vu sur TikTok »).
   */
  bleed?: 'both' | 'end'
}

type Ends = { atStart: boolean; atEnd: boolean }

/** Tolérance d'un pixel : les positions de défilement peuvent tomber entre deux pixels. */
const EDGE_TOLERANCE = 1

/** Part de la largeur visible parcourue par un clic : une « page » de cartes. */
const PAGE_RATIO = 0.9

function readEnds(list: HTMLElement): Ends {
  const atStart = list.scrollLeft <= EDGE_TOLERANCE
  const visibleRight = list.scrollLeft + list.clientWidth
  const atEnd = visibleRight >= list.scrollWidth - EDGE_TOLERANCE
  return { atStart, atEnd }
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Rangée : jusqu'au bord de l'écran sur mobile et tablette (marges négatives). */
const LIST_BASE =
  'no-scrollbar relative -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:gap-6'

/**
 * Dès 1024 px. « end » : à gauche, 8 px de marge seulement (pour le contour de focus), pris
 * sur l'écart de 24 px entre les colonnes : la rangée ne passe jamais sous le texte voisin.
 */
const LIST_BLEED = {
  both: 'lg:-mx-8 lg:scroll-px-8 lg:px-8',
  end: 'lg:mr-[-2rem] lg:ml-[-0.5rem] lg:pr-8 lg:pl-2 lg:scroll-pl-2 lg:scroll-pr-8',
} as const

const ARROW_BUTTON =
  'grid size-11 place-items-center rounded-full border-[1.5px] border-ink text-ink transition-colors hover:bg-ink hover:text-bg aria-disabled:cursor-not-allowed aria-disabled:border-line-strong aria-disabled:text-ink-muted aria-disabled:hover:bg-transparent'

export function Rail({ previousLabel, nextLabel, children, bleed = 'both' }: Props) {
  const listRef = useRef<HTMLUListElement>(null)
  const [ends, setEnds] = useState<Ends>({ atStart: true, atEnd: false })

  // Les bouts de la rangée changent avec la largeur de l'écran : on les relit à chaque
  // redimensionnement (le premier appel donne aussi l'état de départ).
  useEffect(() => {
    const list = listRef.current
    if (list === null) {
      return
    }
    const observer = new ResizeObserver(() => setEnds(readEnds(list)))
    observer.observe(list)
    return () => observer.disconnect()
  }, [])

  function handleScroll() {
    const list = listRef.current
    if (list !== null) {
      setEnds(readEnds(list))
    }
  }

  function scrollByPage(direction: 1 | -1) {
    const list = listRef.current
    const isBlocked = direction === 1 ? ends.atEnd : ends.atStart
    if (list === null || isBlocked) {
      return
    }
    const distance = direction * list.clientWidth * PAGE_RATIO
    const behavior = prefersReducedMotion() ? 'auto' : 'smooth'
    list.scrollBy({ left: distance, behavior })
  }

  // Tout tient à l'écran : les boutons ne serviraient à rien.
  const fitsOnScreen = ends.atStart && ends.atEnd

  return (
    <div>
      <div className={`mb-4 flex justify-end gap-2 ${fitsOnScreen ? 'hidden' : ''}`}>
        <button
          type="button"
          className={ARROW_BUTTON}
          aria-label={previousLabel}
          aria-disabled={ends.atStart}
          onClick={() => scrollByPage(-1)}
        >
          <ChevronLeftIcon className="size-5" />
        </button>
        <button
          type="button"
          className={ARROW_BUTTON}
          aria-label={nextLabel}
          aria-disabled={ends.atEnd}
          onClick={() => scrollByPage(1)}
        >
          <ArrowRightIcon className="size-5" />
        </button>
      </div>
      {/* La rangée va jusqu'au bord de l'écran sur mobile (marges négatives), avec la même
          marge intérieure et la même marge d'accroche que la page. « relative » : les textes
          pour lecteur d'écran (sr-only, en position absolue) restent dans la rangée et ne
          font pas déborder la page. */}
      <ul
        ref={listRef}
        onScroll={handleScroll}
        className={`${LIST_BASE} ${LIST_BLEED[bleed]}`}
      >
        {children}
      </ul>
    </div>
  )
}

/**
 * Largeur d'une carte : 2 cartes et un bout de la 3ᵉ sur mobile, 3 et un bout dès 768 px,
 * 4 et un quart dès 1024 px. Le quart de carte (50 à 70 px) annonce franchement la suite ;
 * avec 4 cartes exactes, il ne restait qu'une tranche de 8 px, prise pour un débordement
 * (critique 7, m67). Calcul : 4,25 cartes et 4 écarts de 24 px remplissent la largeur
 * visible, marge droite de 32 px comprise (100 % + 2 rem − 6 rem = 100 % − 4 rem).
 */
export const RAIL_ITEM = 'w-[45%] shrink-0 snap-start md:w-[31%] lg:w-[calc((100%-4rem)/4.25)]'
