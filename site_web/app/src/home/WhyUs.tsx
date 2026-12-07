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

export function WhyUs() {
  const name = shop.name === '' ? 'nous' : shop.name
  return (
    <section aria-labelledby="pourquoi-titre" className="bg-surface">
      <div className="page-x section-y mx-auto max-w-content">
        <SectionHeading id="pourquoi-titre" number="02" title={`Pourquoi commander chez ${name}`} />
        <ul className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {points().map((point, index) => (
            <li key={point.title}>
              <Reveal index={index}>
                <span className="grid size-12 place-items-center rounded-full bg-surface-muted text-ink">
                  {point.icon}
                </span>
                <h3 className="mt-4 text-lg font-semibold">{point.title}</h3>
                <p className="mt-1 text-ink-muted">{point.text}</p>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
