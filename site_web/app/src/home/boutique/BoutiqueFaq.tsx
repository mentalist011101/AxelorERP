import { shop } from '../../data/catalogue'

// Questions fréquentes : uniquement des réponses certaines (commande, paiement, « sur
// commande », articles neufs, achat en lot). La livraison s'ajoute quand boutique.json la décrit.

type Question = { question: string; answer: string }

function questions(): Question[] {
  const list: Question[] = [
    {
      question: 'Comment passer commande ?',
      answer:
        'Ajoutez vos articles au panier, puis touchez « Commander sur WhatsApp ». Le message est déjà rédigé : il ne reste qu’à l’envoyer. Nous vous répondons pour confirmer la disponibilité et la livraison.',
    },
    { question: 'Comment payer ?', answer: 'À la livraison, ou par Mobile Money. Il n’y a aucun paiement sur ce site.' },
    {
      question: 'Que veut dire « Sur commande » ?',
      answer:
        'L’article n’est pas en rayon en ce moment, mais vous pouvez le commander. Nous vous indiquons le délai sur WhatsApp avant toute confirmation.',
    },
    { question: 'Les articles sont-ils neufs ?', answer: 'Oui, tous les articles du catalogue sont vendus neufs.' },
    {
      question: 'Je suis revendeur, puis-je acheter en lot ?',
      answer:
        'Oui. Écrivez-nous sur WhatsApp avec les articles et les quantités voulus : nous vous répondons avec un prix pour le lot.',
    },
  ]
  if (shop.delivery !== '') {
    list.push({ question: 'Comment se passe la livraison ?', answer: shop.delivery })
  }
  return list
}

export function BoutiqueFaq() {
  return (
    <section className="bq-section" aria-labelledby="faq-titre">
      <div className="bq-w bq-faq">
        <div>
          <h2 id="faq-titre" className="bq-h2">
            Vos questions
          </h2>
          <p className="bq-lead">Une autre question ? Écrivez-nous sur WhatsApp.</p>
        </div>
        <div>
          {questions().map((item, index) => (
            <details key={item.question} open={index === 0}>
              <summary>
                {item.question}
                <i aria-hidden="true" />
              </summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
