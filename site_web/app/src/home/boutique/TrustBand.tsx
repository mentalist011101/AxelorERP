import { ChatBubbleIcon, SparkIcon, TruckIcon, WalletIcon } from '../../components/icons'
import { shop } from '../../data/catalogue'

// Bande de confiance sous le héros : seulement ce que DLEC a dit (articles neufs, paiement à
// la livraison ou par Mobile Money, livraison dans sa ville, réponse sur WhatsApp).

export function TrustBand() {
  const delivery = shop.city === '' ? 'Livraison possible' : `Livraison à ${shop.city}`
  const deliveryNote = shop.deliveryDelay === '' ? 'Quartier à préciser sur WhatsApp' : shop.deliveryDelay
  return (
    <aside className="bq-trust" aria-label="Pourquoi commander chez nous">
      <ul className="bq-w">
        <li>
          <span className="bq-ic" aria-hidden="true">
            <SparkIcon />
          </span>
          <span>
            Articles neufs<small>Tout le catalogue</small>
          </span>
        </li>
        <li>
          <span className="bq-ic" aria-hidden="true">
            <WalletIcon />
          </span>
          <span>
            Paiement à la livraison<small>ou par Mobile Money</small>
          </span>
        </li>
        <li>
          <span className="bq-ic" aria-hidden="true">
            <TruckIcon />
          </span>
          <span>
            {delivery}
            <small>{deliveryNote}</small>
          </span>
        </li>
        <li>
          <span className="bq-ic" aria-hidden="true">
            <ChatBubbleIcon />
          </span>
          <span>
            Conseil sur WhatsApp<small>Avant et après l’achat</small>
          </span>
        </li>
      </ul>
    </aside>
  )
}
