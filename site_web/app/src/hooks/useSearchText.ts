import { useEffect, useState } from 'react'
import { useLocation, useNavigationType } from 'react-router'

// Texte du champ de recherche du catalogue.
//
// Le champ garde sa valeur dans un état local, mis à jour à chaque touche : rien ne peut
// écraser une frappe en cours, même sur un téléphone lent (critique 1, M6). L'adresse
// (?q=…) n'est mise à jour qu'ensuite, après une courte pause de frappe, pour pouvoir
// partager un lien filtré.
//
// Dans l'autre sens, le champ ne reprend la valeur de l'adresse que lors d'une vraie
// navigation (lien, bouton Précédent) ; jamais quand l'adresse vient d'être réécrite
// par le champ lui-même (navigation de type « REPLACE »).

/** Pause de frappe avant d'écrire la recherche dans l'adresse. */
const URL_SYNC_DELAY_MS = 250

export function useSearchText(urlQuery: string, writeUrlQuery: (value: string) => void) {
  const location = useLocation()
  const navigationType = useNavigationType()
  const [text, setText] = useState(urlQuery)
  const [seenLocationKey, setSeenLocationKey] = useState(location.key)

  // Navigation extérieure (loupe de l'en-tête, lien de famille, Précédent) : le champ suit l'adresse.
  if (location.key !== seenLocationKey) {
    setSeenLocationKey(location.key)
    if (navigationType !== 'REPLACE' && text !== urlQuery) {
      setText(urlQuery)
    }
  }

  // Après une pause de frappe, l'adresse reçoit la valeur du champ.
  useEffect(() => {
    if (text === urlQuery) {
      return
    }
    const timer = window.setTimeout(() => writeUrlQuery(text), URL_SYNC_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [text, urlQuery, writeUrlQuery])

  return [text, setText] as const
}
