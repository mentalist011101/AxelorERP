import type { ReactNode } from 'react'
import { ChatBubbleIcon, SparkIcon, TruckIcon, WalletIcon } from '../components/icons'
import { Reveal } from '../components/Reveal'
import { SectionHeading } from '../components/SectionHeading'
import { shop } from '../data/catalogue'

// Réassurance en quatre points courts. Le texte de livraison reprend boutique.json s'il est rempli.

type Point = { icon: ReactNode; title: string; text: string }

function deliveryPoint(): Point {
  const title = shop.city === '' ? 'Livraison' : `Livraison à ${shop.city}`
  const text =
    shop.delivery === ''
      ? 'Frais et délai confirmés sur WhatsApp, selon votre quartier.'
      : shop.delivery
  return { icon: <TruckIcon className="size-6" />, title, text }
}

function points(): Point[] {
  return [
    {
      icon: <SparkIcon className="size-6" />,
      title: 'Articles neufs',
      text: 'Tous nos articles sont vendus neufs.',
    },
    deliveryPoint(),
    {
      icon: <WalletIcon className="size-6" />,
      title: 'Paiement à la livraison',
      text: 'Rien à payer en ligne : réglez à la réception ou par Mobile Money.',
    },
    {
      icon: <ChatBubbleIcon className="size-6" />,
      title: 'Conseil sur WhatsApp',
      text: 'Une question sur une taille, une contenance ou un délai ? Écrivez-nous.',
    },
  ]
}

/** Nom de la boutique insécable (« DLEC Company » ne se coupe pas en fin de titre). */
function unbreakableShopName(): string {
  if (shop.name === '') {
    return 'nous'
  }
  return shop.name.replace(/ /g, '\u00a0')
}

export function WhyUs() {
  const name = unbreakableShopName()
  return (
    <section aria-labelledby="pourquoi-titre" className="bg-surface-muted">
      <div className="page-x section-y mx-auto max-w-content">
        <SectionHeading id="pourquoi-titre" number="02" title={`Pourquoi commander chez ${name}`} />
        {/* Mobile : liste compacte, pictogramme à gauche ; tablette : 2 × 2 ; ordinateur : 4 colonnes. */}
        <ul className="grid gap-x-6 gap-y-5 sm:grid-cols-2 sm:gap-y-8 lg:grid-cols-4">
          {points().map((point, index) => (
            <li key={point.title}>
              <Reveal index={index} className="flex gap-4 lg:flex-col lg:gap-0">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-accent text-white lg:size-12">
                  {point.icon}
                </span>
                <span className="block">
                  <h3 className="text-lg font-extrabold lg:mt-4">{point.title}</h3>
                  <p className="mt-0.5 text-ink-muted lg:mt-1">{point.text}</p>
                </span>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
