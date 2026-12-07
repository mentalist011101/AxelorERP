import { m } from 'motion/react'
import type { Family } from '../../data/catalogue'
import { PILL_SPRING } from '../../lib/motion'

// Puces de famille, défilables horizontalement sur mobile.
// La pastille active glisse d'une puce à l'autre (layoutId).

type Props = {
  families: Family[]
  totalCount: number
  activeCode: string | null
  onChange: (code: string | null) => void
}

type ChipProps = {
  label: string
  count: number
  isActive: boolean
  onClick: () => void
}

function Chip({ label, count, isActive, onClick }: ChipProps) {
  const colors = isActive
    ? 'border-accent-strong text-accent-strong'
    : 'border-line bg-surface text-ink hover:border-line-strong'
  return (
    <button
      type="button"
      aria-pressed={isActive}
      onClick={onClick}
      className={`relative inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold whitespace-nowrap transition-colors ${colors}`}
    >
      {isActive ? (
        <m.span
          layoutId="filtre-actif"
          transition={PILL_SPRING}
          className="absolute inset-0 -z-10 rounded-full bg-accent-tint"
          aria-hidden="true"
        />
      ) : null}
      {label}
      <span className={isActive ? 'text-accent-strong' : 'text-ink-muted'}>{count}</span>
    </button>
  )
}

export function CategoryFilter({ families, totalCount, activeCode, onChange }: Props) {
  return (
    <div role="group" aria-label="Filtrer par famille" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <div className="isolate flex gap-2 py-1 sm:flex-wrap">
        <Chip label="Tout" count={totalCount} isActive={activeCode === null} onClick={() => onChange(null)} />
        {families.map((family) => (
          <Chip
            key={family.code}
            label={family.name}
            count={family.count}
            isActive={activeCode === family.code}
            onClick={() => onChange(family.code)}
          />
        ))}
      </div>
    </div>
  )
}
