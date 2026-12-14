import { WhatsAppButton } from '../../components/WhatsAppButton'
import { shop } from '../../data/catalogue'

// Revendeurs : DLEC vend aussi en lot. Le message WhatsApp laisse la liste à compléter.
// Sans numéro, le bouton reste visible mais désactivé, avec la mention habituelle.

const SHOP_NAME = shop.name === '' ? 'DLEC' : shop.name

function resellerMessage(): string {
  const greeting = shop.name === '' ? 'Bonjour,' : `Bonjour ${shop.name},`
  return `${greeting} je suis revendeur et je voudrais un prix pour un lot :\n\n• article :\n• quantité :\n\nMerci.`
}

export function ResellerBand() {
  return (
    <section className="bq-section bq-pro" aria-labelledby="revendeurs-titre">
      <div className="bq-w bq-pro-in">
        <div>
          <h2 id="revendeurs-titre" className="bq-h2">
            Revendeur ? Achetez en lot.
          </h2>
          <p className="bq-lead">Dites-nous les articles et les quantités : {SHOP_NAME} vous répond avec un prix pour le lot.</p>
        </div>
        <WhatsAppButton tone="whatsapp" label="Demander un prix en lot" message={resellerMessage()} />
      </div>
    </section>
  )
}
