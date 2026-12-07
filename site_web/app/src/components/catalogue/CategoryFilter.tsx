import { m, useReducedMotion } from 'motion/react'
import { useEffect, useRef } from 'react'
import type { Family } from '../../data/catalogue'
import { PILL_SPRING } from '../../lib/motion'

// Puces de famille, défilables horizontalement sur mobile.
// La pastille active glisse d'une puce à l'autre (layoutId), et la barre défile
// pour que la puce active soit toujours visible (arrivée depuis une carte de famille).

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
      data-active={isActive ? 'true' : undefined}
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

/** Fait défiler la barre (et elle seule, jamais la page) pour centrer la puce active. */
function useCenterActiveChip(activeCode: string | null) {
  const scrollerRef = useRef<HTMLDivElement>(null)
  const reduceMotion = useReducedMotion()
  const isFirstRun = useRef(true)

  useEffect(() => {
    const scroller = scrollerRef.current
    const chip = scroller?.querySelector<HTMLElement>('[data-active="true"]')
    if (scroller === null || scroller === undefined || chip === null || chip === undefined) {
      return
    }
    const centeredLeft = chip.offsetLeft - (scroller.clientWidth - chip.offsetWidth) / 2
    // Au premier affichage, saut direct ; ensuite, glissement doux (sauf animations réduites).
    const smooth = !isFirstRun.current && reduceMotion !== true
    isFirstRun.current = false
    scroller.scrollTo({ left: Math.max(centeredLeft, 0), behavior: smooth ? 'smooth' : 'auto' })
  }, [activeCode, reduceMotion])

  return scrollerRef
}

export function CategoryFilter({ families, totalCount, activeCode, onChange }: Props) {
  const scrollerRef = useCenterActiveChip(activeCode)
  return (
    <div
      ref={scrollerRef}
      role="group"
      aria-label="Filtrer par famille"
      className="relative -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0"
    >
      <div className="isolate flex w-max gap-2 py-1 pr-4 sm:w-auto sm:flex-wrap sm:pr-0">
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
