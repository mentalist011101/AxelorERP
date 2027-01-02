import { LONG_LABELS, SHORT_LABELS } from '../data/availability'
import type { Availability } from '../data/types'
import { AlertIcon, CheckIcon, ClockIcon, QuestionIcon } from './icons'

// Puce de disponibilité : pictogramme + libellé, jamais la couleur seule.

const STYLES: Record<Availability, string> = {
  en_stock: 'bg-success-tint text-success',
  stock_faible: 'bg-warning-tint text-warning',
  sur_commande: 'bg-surface-muted text-ink-muted',
  inconnu: 'bg-surface-muted text-ink-muted',
}

function BadgeIcon({ availability }: { availability: Availability }) {
  const className = 'size-4 shrink-0'
  if (availability === 'en_stock') {
    return <CheckIcon className={className} />
  }
  if (availability === 'stock_faible') {
    return <AlertIcon className={className} />
  }
  if (availability === 'sur_commande') {
    return <ClockIcon className={className} />
  }
  return <QuestionIcon className={className} />
}

type Props = {
  availability: Availability
  /** Libellé complet (fiche article) plutôt que court (carte). */
  long?: boolean
}

export function AvailabilityBadge({ availability, long = false }: Props) {
  const label = long ? LONG_LABELS[availability] : SHORT_LABELS[availability]
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold sm:text-sm ${STYLES[availability]}`}
    >
      <BadgeIcon availability={availability} />
      {label}
    </span>
  )
}
