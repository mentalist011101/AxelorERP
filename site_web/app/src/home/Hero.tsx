import { ButtonLink } from '../components/Button'
import { ArrowRightIcon } from '../components/icons'
import { WhatsAppButton } from '../components/WhatsAppButton'
import { catalogue, families, shop } from '../data/catalogue'
import { buildContactMessage } from '../lib/whatsapp'
import { HeroOrderScene } from './HeroOrderScene'

// Héros : promesse, deux actions, une scène de commande et trois repères courts.
// Aucune animation au chargement (inspiration.md, 2.5).

/**
 * Au-delà de ce nombre d'articles, le compte devient un argument (« 120 articles ») ;
 * en dessous, il dirait surtout que le choix est petit (critique 1, m25).
 */
const MIN_PRODUCTS_TO_SHOW_COUNT = 50

type Fact = { value: string; label: string }

function heroFacts(): Fact[] {
  const facts: Fact[] = []
  const productCount = catalogue.products.length
  if (productCount >= MIN_PRODUCTS_TO_SHOW_COUNT) {
    facts.push({ value: String(productCount), label: 'articles' })
  } else if (families.length > 1) {
    facts.push({ value: String(families.length), label: 'familles' })
  }
  facts.push({ value: '100\u00a0%', label: 'neufs' })
  // Libellé direct : le chiffre « 0 FCFA » pouvait se lire « gratuit » (critique 2, m32).
  facts.push({ value: 'Paiement', label: 'à la livraison ou Mobile Money' })
  return facts
}

function HeroFacts() {
  if (catalogue.products.length === 0) {
    return null
  }
  const facts = heroFacts()
  return (
    <dl className="grid max-w-md grid-cols-[auto_auto_1fr] gap-6 border-t border-line pt-5 lg:col-start-1 lg:row-start-2 lg:self-start">
      {facts.map((fact) => (
        <div key={fact.label} className="flex flex-col-reverse">
          <dt className="mt-1 text-sm text-ink-muted">{fact.label}</dt>
          <dd className="font-display text-2xl font-extrabold whitespace-nowrap sm:text-3xl">{fact.value}</dd>
        </div>
      ))}
    </dl>
  )
}

export function Hero() {
  const destination = shop.city === '' ? 'livré chez vous' : `livré à\u00a0${shop.city}`

  return (
    <section className="page-x mx-auto grid w-full max-w-content gap-8 pt-6 sm:pt-10 lg:grid-cols-[1fr_1.1fr] lg:gap-x-12 lg:pt-14">
      <div className="lg:col-start-1 lg:row-start-1 lg:self-end">
        <p className="text-sm font-semibold text-ink-muted">Articles neufs · Commande sur WhatsApp</p>
        <h1 className="text-display mt-3 max-w-[16ch]">Du neuf pour toute la maison, {destination}.</h1>
        <p className="mt-5 max-w-xl text-lg text-ink-muted">
          Électroménager, électronique, vélos, vaisselle, meubles et articles pour bébé. Choisissez en
          ligne, commandez sur WhatsApp, payez à la livraison ou par Mobile Money.
        </p>
        {/* Côte à côte quand la place suffit ; empilés et de même largeur sinon (critique 2, m35). */}
        <div className="mt-8 grid gap-3 sm:grid-flow-col sm:justify-start lg:max-w-xs lg:grid-flow-row xl:max-w-none xl:grid-flow-col">
          <ButtonLink to="/catalogue" variant="ink">
            Voir le catalogue
            <ArrowRightIcon />
          </ButtonLink>
          <WhatsAppButton
            tone="outline"
            label="Commander sur WhatsApp"
            message={buildContactMessage(shop.name)}
            fullWidth
            hideWhenMissing
          />
        </div>
      </div>
      {/* Sur mobile, la scène suit directement les boutons ; sur ordinateur, elle occupe la colonne de droite. */}
      <HeroOrderScene className="h-[22rem] sm:h-[26rem] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:h-[32rem] lg:self-center" />
      <HeroFacts />
    </section>
  )
}
