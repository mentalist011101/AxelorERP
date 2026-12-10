import { SORT_OPTIONS, isSortKey, type SortKey } from '../../lib/search'

// Tri natif (fiable au clavier et sur mobile) : ordre du catalogue, prix, nom.

type Props = {
  value: SortKey
  onChange: (value: SortKey) => void
}

export function SortSelect({ value, onChange }: Props) {
  return (
    <div className="flex items-center gap-2">
      <label htmlFor="tri" className="text-sm font-semibold whitespace-nowrap">
        Trier par
      </label>
      <select
        id="tri"
        value={value}
        onChange={(event) => {
          const next = event.target.value
          if (isSortKey(next)) {
            onChange(next)
          }
        }}
        className="h-11 rounded-field border border-line-strong bg-surface pr-8 pl-3 text-sm"
      >
        {SORT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  )
}
