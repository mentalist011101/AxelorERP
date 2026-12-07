import { shop } from '../../data/catalogue'

// Bandeau d'information en haut de page : toujours une seule ligne, sans bouton.
// Sous 640 px, la fin (« ou Mobile Money ») est retirée pour tenir sur un petit Android.
// Il est dans un repère <aside> pour que tout le contenu soit dans une région nommée.

export function InfoBar() {
  const delivery = shop.city === '' ? 'Livraison possible' : `Livraison à ${shop.city}`
  return (
    <aside aria-label="Informations pratiques">
      <p className="page-x flex min-h-8 items-center justify-center overflow-hidden bg-surface-muted py-1.5 text-center text-xs font-medium whitespace-nowrap text-ink sm:text-sm">
        {delivery}
        <span aria-hidden="true" className="px-2 text-ink-muted">
          ·
        </span>
        Paiement à la livraison
        <span className="hidden sm:inline">&nbsp;ou Mobile Money</span>
      </p>
    </aside>
  )
}
