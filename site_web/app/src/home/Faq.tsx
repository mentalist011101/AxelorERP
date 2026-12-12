import { PlusIcon } from '../components/icons'
import { SectionHeading } from '../components/SectionHeading'
import { shop } from '../data/catalogue'

// Questions fréquentes : uniquement des réponses certaines. Les questions dont la réponse
// dépend de la boutique (frais, garantie, retours) n'apparaîtront qu'une fois renseignées.

type Question = { question: string; answer: string }

function questions(): Question[] {
  const list: Question[] = [
    {
      question: 'Comment passer commande ?',
      answer:
        'Ajoutez vos articles au panier, puis touchez « Commander sur WhatsApp ». Le message est déjà rédigé : il ne reste qu’à l’envoyer. Nous vous répondons pour confirmer la disponibilité et la livraison.',
    },
    {
      question: 'Comment payer ?',
      answer: 'À la livraison, ou par Mobile Money. Il n’y a aucun paiement sur ce site.',
    },
    {
      question: 'Que veut dire « Sur commande » ?',
      answer:
        'L’article n’est pas en rayon en ce moment, mais vous pouvez le commander. Nous vous indiquons le délai sur WhatsApp avant toute confirmation.',
    },
    {
      question: 'Les articles sont-ils neufs ?',
      answer: 'Oui, tous les articles du catalogue sont vendus neufs.',
    },
  ]
  if (shop.delivery !== '') {
    list.push({ question: 'Comment se passe la livraison ?', answer: shop.delivery })
  }
  return list
}

/** number : rang de la section (« 05 », ou « 06 » quand la section TikTok est affichée). */
export function Faq({ number }: { number: string }) {
  return (
    <section aria-labelledby="faq-titre" className="page-x mx-auto w-full max-w-content">
      <div className="grid gap-8 lg:grid-cols-[1fr_1.6fr] lg:items-start lg:gap-16">
        <SectionHeading id="faq-titre" number={number} title="Questions fréquentes" />
        <div className="divide-y divide-line border-y border-line">
          {questions().map((item) => (
            <details key={item.question} className="group">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 text-lg font-semibold">
                {item.question}
                <PlusIcon className="size-5 shrink-0 transition-transform duration-200 group-open:rotate-45" />
              </summary>
              <p className="max-w-2xl pb-5 text-ink-muted">{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
