import { useState } from 'react'
import { useLocation } from 'react-router'

// Nombre d'articles affichés dans le catalogue (critique 5, M10) : 24 d'abord, puis 24 de
// plus à chaque clic sur « Afficher plus ». Afficher cent cartes d'un coup bloquait un
// téléphone d'entrée de gamme pendant une demi-seconde.
// - Le compte revient à 24 dès que la famille, la recherche ou le tri change (`resetKey`).
// - Il est mémorisé pour l'entrée d'historique en cours (sessionStorage) : au retour d'une
//   fiche, les articles déjà affichés sont toujours là et le défilement revient au bon endroit.

export const PAGE_SIZE = 24

/**
 * Reste jugé trop petit pour un clic de plus (critique 6, m61) : s'il ne resterait que 8
 * articles ou moins après la tranche suivante, on les affiche avec elle. Une famille de
 * 28 articles s'affiche donc en entier d'emblée, et jamais plus de 32 cartes d'un coup.
 */
const SMALL_REST = 8

/** Nombre d'articles affichés après la prochaine tranche (0 : premier affichage). */
export function nextVisibleCount(currentCount: number, totalCount: number): number {
  const target = currentCount + PAGE_SIZE
  const restAfterTarget = totalCount - target
  if (restAfterTarget <= SMALL_REST) {
    return totalCount
  }
  return target
}

const STORAGE_PREFIX = 'dlec-catalogue-affiches:'

type SavedCount = {
  resetKey: string
  count: number
}

/** Clé de l'entrée d'historique : la première page d'un onglet s'appelle toujours « default ». */
function historyKey(key: string, pathname: string, search: string): string {
  if (key === 'default') {
    return STORAGE_PREFIX + pathname + search
  }
  return STORAGE_PREFIX + key
}

/** Compte mémorisé pour cette entrée d'historique et ces filtres, sinon 24. */
function readSavedCount(storageKey: string, resetKey: string): number {
  try {
    const raw = window.sessionStorage.getItem(storageKey)
    if (raw === null) {
      return PAGE_SIZE
    }
    const saved = JSON.parse(raw) as Partial<SavedCount>
    const savedCount = saved.count
    const sameFilters = saved.resetKey === resetKey
    if (sameFilters && typeof savedCount === 'number' && savedCount > PAGE_SIZE) {
      return savedCount
    }
  } catch {
    // Stockage indisponible (navigation privée stricte) : on repart de 24.
  }
  return PAGE_SIZE
}

function saveCount(storageKey: string, saved: SavedCount): void {
  try {
    window.sessionStorage.setItem(storageKey, JSON.stringify(saved))
  } catch {
    // Sans stockage, seul le retour depuis une fiche repart de 24 : rien de bloquant.
  }
}

/** Nombre d'articles à afficher, et l'action « 24 de plus » (ou « tout le reste »). */
export function useVisibleCount(
  resetKey: string,
  totalCount: number,
): { visibleCount: number; showMore: () => void } {
  const location = useLocation()
  const storageKey = historyKey(location.key, location.pathname, location.search)
  const [state, setState] = useState<SavedCount>(() => {
    const count = readSavedCount(storageKey, resetKey)
    return { resetKey, count }
  })

  // Filtres changés : on repart de 24, et on l'enregistre tout de suite (mise à jour pendant
  // le rendu, recommandée par React pour un état qui dépend d'une valeur reçue). Sans cela,
  // revenir à « Tout » après un autre filtre rendrait les 48 articles d'avant.
  const filtersChanged = state.resetKey !== resetKey
  if (filtersChanged) {
    setState({ resetKey, count: PAGE_SIZE })
  }
  const requestedCount = filtersChanged ? PAGE_SIZE : state.count
  // Premier affichage : 24, ou tout si le reste serait petit (m61).
  const firstCount = nextVisibleCount(0, totalCount)
  const visibleCount = Math.max(requestedCount, firstCount)

  function showMore() {
    const next: SavedCount = { resetKey, count: nextVisibleCount(visibleCount, totalCount) }
    setState(next)
    saveCount(storageKey, next)
  }

  return { visibleCount, showMore }
}
