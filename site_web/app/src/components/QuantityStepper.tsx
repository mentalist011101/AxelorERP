import { useState } from 'react'
import { MAX_QUANTITY } from '../cart/storage'
import { MinusIcon, PlusIcon } from './icons'

// Sélecteur de quantité : − / champ / +, boutons de 44 × 44 px.

type Props = {
  value: number
  onChange: (value: number) => void
  /** Nom de l'article, pour des libellés accessibles précis. */
  productName: string
  size?: 'md' | 'sm'
}

function clamp(value: number): number {
  return Math.min(Math.max(value, 1), MAX_QUANTITY)
}

export function QuantityStepper({ value, onChange, productName, size = 'md' }: Props) {
  // Texte saisi, gardé à part pour permettre d'effacer le champ avant de taper un nombre.
  const [draft, setDraft] = useState(String(value))
  const [syncedValue, setSyncedValue] = useState(value)

  // Quand la quantité change ailleurs (boutons, panier), le champ suit.
  if (syncedValue !== value) {
    setSyncedValue(value)
    setDraft(String(value))
  }

  function commitDraft() {
    const parsed = Number.parseInt(draft, 10)
    const next = Number.isNaN(parsed) ? value : clamp(parsed)
    setDraft(String(next))
    onChange(next)
  }

  const height = size === 'md' ? 'h-12' : 'h-11'
  const buttonClasses =
    'grid size-11 place-items-center rounded-full text-ink transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:text-line-strong'

  return (
    <div
      role="group"
      aria-label={`Quantité de ${productName}`}
      className={`inline-flex items-center gap-1 rounded-field border border-line-strong bg-surface px-0.5 ${height}`}
    >
      <button
        type="button"
        className={buttonClasses}
        onClick={() => onChange(clamp(value - 1))}
        disabled={value <= 1}
        aria-label="Diminuer la quantité"
      >
        <MinusIcon className="size-4" />
      </button>
      <input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        aria-label="Quantité"
        value={draft}
        onChange={(event) => setDraft(event.target.value.replace(/\D/g, ''))}
        onBlur={commitDraft}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            commitDraft()
          }
        }}
        className="w-10 bg-transparent text-center text-base font-semibold tabular-nums focus-visible:outline-offset-0"
      />
      <button
        type="button"
        className={buttonClasses}
        onClick={() => onChange(clamp(value + 1))}
        disabled={value >= MAX_QUANTITY}
        aria-label="Augmenter la quantité"
      >
        <PlusIcon className="size-4" />
      </button>
    </div>
  )
}
