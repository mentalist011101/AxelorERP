import { useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { SearchIcon } from '../icons'

// Recherche bien en évidence dans l'en-tête (RETOURS.md, 2026-12-10, idée Amazon) : dès
// 768 px, un vrai champ, et non plus une simple loupe. L'envoi ouvre le catalogue filtré
// (?q=…). Sur la page Catalogue, qui a déjà son grand champ, il n'est pas répété.
// Sous 768 px, la loupe de l'en-tête reste (place limitée) : elle ouvre le catalogue,
// curseur dans le champ.

export function HeaderSearch() {
  const location = useLocation()
  const navigate = useNavigate()
  const [text, setText] = useState('')

  if (location.pathname === '/catalogue') {
    return null
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const query = text.trim()
    const destination = query === '' ? '/catalogue' : `/catalogue?q=${encodeURIComponent(query)}`
    navigate(destination, { state: { focusSearch: query === '' } })
    setText('')
  }

  return (
    <form role="search" onSubmit={handleSubmit} className="relative hidden max-w-[35rem] flex-1 md:block">
      <label htmlFor="recherche-entete" className="sr-only">
        Rechercher un article
      </label>
      <input
        id="recherche-entete"
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        placeholder="Rechercher"
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="h-[2.875rem] w-full rounded-full border-2 border-line bg-surface-muted pr-12 pl-5 text-base placeholder:text-ink-muted focus:border-accent focus:bg-white focus:outline-none"
      />
      <button
        type="submit"
        aria-label="Lancer la recherche"
        className="absolute top-0 right-0 grid size-11 place-items-center rounded-full text-ink hover:bg-surface-muted"
      >
        <SearchIcon className="size-5" />
      </button>
    </form>
  )
}
