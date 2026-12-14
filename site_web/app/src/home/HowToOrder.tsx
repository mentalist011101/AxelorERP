import { Reveal } from '../components/Reveal'
import { SectionHeading } from '../components/SectionHeading'

// Comment commander, en trois étapes : indispensable puisqu'il n'y a pas de paiement en ligne.

const STEPS = [
  {
    title: 'Choisissez vos articles',
    text: 'Ajoutez-les au panier depuis le catalogue, avec la quantité voulue.',
  },
  {
    title: 'Envoyez votre panier sur WhatsApp',
    text: 'Le message est prêt : articles, quantités et total. Nous confirmons la disponibilité.',
  },
  {
    title: 'Recevez, puis payez',
    text: 'Payez à la livraison ou par Mobile Money. Aucun paiement en ligne.',
  },
]

/** number : rang de la section (« 04 », ou « 05 » quand la section TikTok est affichée). */
export function HowToOrder({ number }: { number: string }) {
  return (
    <section aria-labelledby="commander-titre" className="on-dark bg-ink text-white">
      <div className="page-x section-y mx-auto w-full max-w-content">
      <SectionHeading id="commander-titre" number={number} title="Commander en trois gestes" />
      <ol className="grid gap-8 md:grid-cols-3 md:gap-10">
        {STEPS.map((step, index) => (
          <li key={step.title}>
            <Reveal index={index} className="h-full border-t-4 border-tag pt-5">
              <span aria-hidden="true" className="font-display text-4xl leading-none font-black text-tag [font-stretch:120%]">
                {index + 1}
              </span>
              <h3 className="mt-4 text-xl font-extrabold">
                <span className="sr-only">Étape {index + 1} : </span>
                {step.title}
              </h3>
              <p className="mt-2 text-on-dark-muted">{step.text}</p>
            </Reveal>
          </li>
        ))}
      </ol>
      </div>
    </section>
  )
}
