import type { MouseEvent, ReactNode } from 'react'
import { useNavigate } from 'react-router'

// Lien vers l'accueil dont l'adresse garde sa barre finale (« /AxelorERP/ ») :
// ouvert dans un nouvel onglet, il ne provoque pas de redirection (critique 1, m19).
// Un clic simple reste une navigation interne, sans rechargement.

type Props = {
  /** Ancre d'une section de l'accueil (« #faq-titre »), facultative. */
  hash?: string
  className?: string
  children: ReactNode
}

function isPlainClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  const hasModifier = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey
  return event.button === 0 && !hasModifier
}

export function HomeLink({ hash = '', className, children }: Props) {
  const navigate = useNavigate()

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    if (!isPlainClick(event)) {
      return
    }
    event.preventDefault()
    navigate({ pathname: '/', hash })
  }

  // Adresse complète, avec la base du site (« /AxelorERP/ » sur GitHub Pages, « / » ailleurs).
  const href = import.meta.env.BASE_URL + hash

  return (
    <a href={href} onClick={handleClick} className={className}>
      {children}
    </a>
  )
}
