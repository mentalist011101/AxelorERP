import { useEffect, useRef, type FormEvent } from 'react'
import { CloseIcon, SearchIcon } from '../icons'

// Recherche instantanée, avec bouton d'envoi (utile sur mobile) et bouton d'effacement.
// Le champ est contrôlé par un état local de la page (voir hooks/useSearchText.ts).

type Props = {
  value: string
  onChange: (value: string) => void
  /** Envoi (touche Entrée ou bouton) : écrit tout de suite la recherche dans l'adresse. */
  onSubmit: () => void
  onClear: () => void
  /**
   * Demande de focus (icône loupe de l'en-tête) : identifiant de la navigation,
   * différent à chaque clic, ou null quand il ne faut pas placer le curseur.
   */
  focusRequest?: string | null
}

/** Vrai sur un écran tactile (doigt), faux avec une souris ou un clavier. */
function isTouchScreen(): boolean {
  return window.matchMedia('(pointer: coarse)').matches
}

export function SearchBox({ value, onChange, onSubmit, onClear, focusRequest = null }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (focusRequest !== null) {
      inputRef.current?.focus()
    }
  }, [focusRequest])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSubmit()
    // Sur téléphone, on ferme le clavier pour dévoiler les résultats.
    // Au clavier d'ordinateur, le focus reste dans le champ.
    if (isTouchScreen()) {
      inputRef.current?.blur()
    }
  }

  function clear() {
    onClear()
    inputRef.current?.focus()
  }

  return (
    <form role="search" onSubmit={handleSubmit} className="flex gap-2">
      <div className="relative flex-1">
        <label htmlFor="recherche" className="sr-only">
          Rechercher un article
        </label>
        <SearchIcon className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-muted" />
        <input
          ref={inputRef}
          id="recherche"
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          placeholder="Rechercher un article"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-12 w-full rounded-field border border-line-strong bg-surface pr-12 pl-11 text-base placeholder:text-ink-muted"
        />
        {value === '' ? null : (
          <button
            type="button"
            onClick={clear}
            className="absolute top-1/2 right-1 grid size-11 -translate-y-1/2 place-items-center rounded-full text-ink-muted hover:text-ink"
            aria-label="Effacer la recherche"
          >
            <CloseIcon className="size-4" />
          </button>
        )}
      </div>
      <button
        type="submit"
        className="inline-flex h-12 shrink-0 items-center gap-2 rounded-full bg-ink px-4 font-semibold whitespace-nowrap text-bg hover:bg-ink-muted sm:px-6"
      >
        <SearchIcon className="size-5 sm:hidden" />
        <span className="sr-only sm:not-sr-only">Rechercher</span>
      </button>
    </form>
  )
}
