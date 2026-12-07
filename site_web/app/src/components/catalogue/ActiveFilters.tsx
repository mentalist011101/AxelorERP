import { CloseIcon } from '../icons'

// Récapitulatif des filtres appliqués, chacun retirable d'un geste.

type Props = {
  familyLabel: string | null
  query: string
  onClearFamily: () => void
  onClearQuery: () => void
}

type TagProps = { label: string; removeLabel: string; onRemove: () => void }

function FilterTag({ label, removeLabel, onRemove }: TagProps) {
  return (
    <li>
      <button
        type="button"
        onClick={onRemove}
        aria-label={removeLabel}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-surface-muted pr-3 pl-4 text-sm font-semibold hover:bg-line"
      >
        {label}
        <CloseIcon className="size-4" />
      </button>
    </li>
  )
}

export function ActiveFilters({ familyLabel, query, onClearFamily, onClearQuery }: Props) {
  const trimmedQuery = query.trim()
  if (familyLabel === null && trimmedQuery === '') {
    return null
  }
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <p className="text-sm text-ink-muted">Filtres :</p>
      <ul className="flex flex-wrap gap-2">
        {familyLabel === null ? null : (
          <FilterTag label={familyLabel} removeLabel={`Retirer le filtre ${familyLabel}`} onRemove={onClearFamily} />
        )}
        {trimmedQuery === '' ? null : (
          <FilterTag
            label={`« ${trimmedQuery} »`}
            removeLabel={`Retirer la recherche ${trimmedQuery}`}
            onRemove={onClearQuery}
          />
        )}
      </ul>
    </div>
  )
}
