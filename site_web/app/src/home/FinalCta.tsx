import { SocialLinks } from '../components/SocialLinks'
import { WhatsAppButton } from '../components/WhatsAppButton'
import { hasWhatsApp, shop } from '../data/catalogue'
import { hasSocialLinks } from '../lib/social'
import { buildContactMessage } from '../lib/whatsapp'

// Dernier appel à l'action, sur fond sombre : poser une question sur WhatsApp.
// Sans numéro WhatsApp ni réseau renseigné, le bloc n'aurait aucune action : il est masqué.

export function FinalCta() {
  if (!hasWhatsApp() && !hasSocialLinks()) {
    return null
  }
  return (
    <section aria-labelledby="contact-titre" className="page-x mx-auto w-full max-w-content">
      <div className="on-dark grid gap-8 rounded-card bg-ink p-8 text-bg sm:p-10 lg:grid-cols-[1.4fr_1fr] lg:items-center lg:p-14">
        <div>
          <h2 id="contact-titre" className="text-heading">
            Une question sur un article ? <span className="whitespace-nowrap">Écrivez-nous.</span>
          </h2>
          <p className="mt-3 max-w-xl text-on-dark-muted">
            Taille, contenance, délai ou livraison : nous vous répondons sur WhatsApp.
          </p>
        </div>
        <div className="flex flex-col gap-4 lg:items-end">
          <WhatsAppButton
            tone="outline-light"
            label="Écrire sur WhatsApp"
            message={buildContactMessage(shop.name)}
            hideWhenMissing
          />
          <SocialLinks />
        </div>
      </div>
    </section>
  )
}
