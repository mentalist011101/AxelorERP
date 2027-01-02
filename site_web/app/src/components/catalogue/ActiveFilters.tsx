import { CloseIcon } from '../icons'

// Rappel de la recherche en cours, retirable d'un geste.
// La famille n'y figure pas : elle est déjà dite par le titre et la puce active
// (critique 2, m38).

type Props = {
  query: string
  onClearQuery: () => void
}

export function ActiveFilters({ query, onClearQuery }: Props) {
  const trimmedQuery = query.trim()
  if (trimmedQuery === '') {
    return null
  }
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <p className="text-sm text-ink-muted">Recherche :</p>
      <button
        type="button"
        onClick={onClearQuery}
        aria-label={`Retirer la recherche ${trimmedQuery}`}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-surface-muted pr-3 pl-4 text-sm font-semibold hover:bg-line"
      >
        « {trimmedQuery} »
        <CloseIcon className="size-4" />
      </button>
    </div>
  )
}
