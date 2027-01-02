import { shop } from '../../data/catalogue'
import { buildProductQuestion } from '../../lib/whatsapp'
import { Button } from '../Button'
import { WhatsAppButton } from '../WhatsAppButton'

// Recherche sans résultat : une phrase utile, effacer la recherche, ou demander sur WhatsApp
// (ce dernier bouton n'apparaît que si le numéro est renseigné).

type Props = {
  query: string
  onClear: () => void
}

export function NoResults({ query, onClear }: Props) {
  const trimmedQuery = query.trim()
  const subject = trimmedQuery === '' ? 'un article' : trimmedQuery
  return (
    <div className="rounded-card border border-line bg-surface px-6 py-10 text-center">
      <h2 className="font-display text-2xl font-bold">Aucun article ne correspond</h2>
      <p className="mx-auto mt-2 max-w-md text-ink-muted">
        {trimmedQuery === ''
          ? 'Essayez une autre famille.'
          : `Rien pour « ${trimmedQuery} » ici. Vérifiez l’orthographe ou essayez un mot plus court.`}
      </p>
      <div className="mt-6 flex flex-col items-stretch gap-3 sm:flex-row sm:items-start sm:justify-center">
        {trimmedQuery === '' ? null : (
          <Button variant="ink" onClick={onClear}>
            Effacer la recherche
          </Button>
        )}
        <WhatsAppButton
          tone="outline"
          label="Demander sur WhatsApp"
          message={buildProductQuestion(shop.name, subject)}
          fullWidth
          hideWhenMissing
        />
      </div>
    </div>
  )
}
