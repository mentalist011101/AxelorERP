import { useId } from 'react'
import { Button } from '../Button'
import { formatCount } from '../../lib/format'
import { nextVisibleCount } from '../../hooks/useVisibleCount'

// Bas de la grille du catalogue (critique 5, M10 ; inspiration.md, 1.2, « Load more » de Muuto) :
// où en est le client (« 24 sur 99 articles ») et un bouton pour voir les 24 suivants.
// Lecteurs d'écran : le bouton est décrit par « 24 sur 99 articles », et la progression est
// annoncée après un clic seulement (un changement de filtre est déjà annoncé par le compteur
// du haut : on n'ajoute pas une seconde annonce).

type Props = {
  visibleCount: number
  totalCount: number
  /** Vrai une fois que le client a cliqué au moins une fois pour ces filtres. */
  announce: boolean
  onShowMore: () => void
}

/** « 24 sur 99 articles ». */
function progressText(visibleCount: number, totalCount: number): string {
  const total = formatCount(totalCount, 'article', 'articles')
  return `${visibleCount} sur ${total}`
}

/**
 * « Afficher 24 articles de plus », ou « Afficher les 26 articles restants » quand le clic
 * affiche tout le reste (critique 6, m61).
 */
function buttonText(addedCount: number, remainingCount: number): string {
  if (addedCount < remainingCount) {
    const articles = formatCount(addedCount, 'article', 'articles')
    return `Afficher ${articles} de plus`
  }
  if (remainingCount === 1) {
    return 'Afficher le dernier article'
  }
  return `Afficher les ${remainingCount} articles restants`
}

export function ShowMore({ visibleCount, totalCount, announce, onShowMore }: Props) {
  const progressId = useId()
  const shownCount = Math.min(visibleCount, totalCount)
  const remainingCount = totalCount - shownCount
  const addedCount = nextVisibleCount(shownCount, totalCount) - shownCount
  const progress = progressText(shownCount, totalCount)
  const announcement = announce ? `${progress} affichés` : ''

  return (
    <div className="mt-10 flex flex-col items-center gap-4 text-center">
      <p id={progressId} className="text-sm font-medium text-ink-muted" aria-hidden="true">
        {progress}
      </p>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
      {remainingCount > 0 ? (
        <Button variant="outline" onClick={onShowMore} aria-describedby={progressId}>
          {buttonText(addedCount, remainingCount)}
        </Button>
      ) : null}
    </div>
  )
}
