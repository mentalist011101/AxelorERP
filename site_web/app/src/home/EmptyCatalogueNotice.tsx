import { WhatsAppButton } from '../components/WhatsAppButton'
import { shop } from '../data/catalogue'
import { buildContactMessage } from '../lib/whatsapp'

// État « catalogue vide » (export pas encore fait, ou aucun article publié).

export function EmptyCatalogueNotice({ headingLevel = 'h2' }: { headingLevel?: 'h1' | 'h2' }) {
  const Heading = headingLevel
  return (
    <div className="rounded-card border border-line bg-surface p-8 text-center lg:p-12">
      <Heading className="font-display text-3xl font-extrabold">Le catalogue est en cours de mise à jour</Heading>
      <p className="mx-auto mt-3 max-w-lg text-ink-muted">
        Nos articles seront bientôt en ligne. En attendant, demandez-nous ce que vous cherchez :
        nous vous répondons avec les prix et la disponibilité.
      </p>
      <WhatsAppButton
        tone="outline"
        label="Demander sur WhatsApp"
        message={buildContactMessage(shop.name)}
        className="mt-6 flex flex-col items-center"
        hideWhenMissing
      />
    </div>
  )
}
