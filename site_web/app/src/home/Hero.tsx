import { ButtonLink } from '../components/Button'
import { ArrowRightIcon } from '../components/icons'
import { WhatsAppButton } from '../components/WhatsAppButton'
import { catalogue, families, shop } from '../data/catalogue'
import { formatPrice } from '../lib/format'
import { buildContactMessage } from '../lib/whatsapp'
import { HeroVisual } from './HeroVisual'

// Héros (direction A « Étiquette ») : grand aplat bleu, promesse en Archivo très gras,
// bouton jaune vers le catalogue, et un visuel (photo d'accueil, boucle vidéo, ou à défaut
// une pile de trois articles avec leur étiquette de prix) et trois repères courts.
// « Paiement à la livraison » n'est dit qu'une fois dans le premier écran, par le bandeau.
// Aucune animation au chargement (inspiration.md, 2.5).

/**
 * Au-delà de ce nombre d'articles, le compte devient un argument (« 120 articles ») ;
 * en dessous, il dirait surtout que le choix est petit (critique 1, m25).
 */
const MIN_PRODUCTS_TO_SHOW_COUNT = 50

type Fact = { value: string; label: string }

/** Plus petit prix affiché du catalogue (articles « prix sur demande » exclus), ou null. */
function lowestPrice(): number | null {
  let lowest: number | null = null
  for (const product of catalogue.products) {
    if (product.price <= 0) {
      continue
    }
    if (lowest === null || product.price < lowest) {
      lowest = product.price
    }
  }
  return lowest
}

/**
 * Trois repères tirés du catalogue. Le paiement à la livraison n'y figure plus : le bandeau
 * le dit déjà, et « Paiement » posé en gros chiffre sonnait faux (critique 3, m40).
 */
function heroFacts(): Fact[] {
  const facts: Fact[] = []
  const productCount = catalogue.products.length
  if (productCount >= MIN_PRODUCTS_TO_SHOW_COUNT) {
    facts.push({ value: String(productCount), label: 'articles' })
  } else if (families.length > 1) {
    facts.push({ value: String(families.length), label: 'familles' })
  }
  facts.push({ value: '100\u00a0%', label: 'neufs' })
  const firstPrice = lowestPrice()
  if (firstPrice !== null) {
    facts.push({ value: formatPrice(firstPrice), label: 'premier prix' })
  }
  return facts
}

/**
 * Valeur en haut, légende dessous : le <dd> passe avant le <dt> à l'affichage (order), et
 * les valeurs restent alignées même si une légende passe sur deux lignes (critique 3, m40).
 */
function HeroFacts() {
  if (catalogue.products.length === 0) {
    return null
  }
  const facts = heroFacts()
  return (
    <dl className="grid max-w-md grid-cols-[auto_auto_1fr] items-start gap-6 border-t border-white/30 pt-5 lg:col-start-1 lg:row-start-2 lg:self-start">
      {facts.map((fact) => (
        <div key={fact.label} className="flex flex-col">
          <dt className="order-2 mt-1 text-sm text-white">{fact.label}</dt>
          <dd className="order-1 font-display text-2xl font-black whitespace-nowrap text-tag tabular-nums [font-stretch:92%] sm:text-3xl">{fact.value}</dd>
        </div>
      ))}
    </dl>
  )
}

export function Hero() {
  const destination = shop.city === '' ? 'livré chez vous' : `livré à\u00a0${shop.city}`

  return (
    <section className="on-dark bg-accent text-white">
    <div className="page-x mx-auto grid w-full max-w-content gap-8 pt-8 pb-10 sm:pt-12 lg:grid-cols-[1fr_1.05fr] lg:gap-x-12 lg:pt-16 lg:pb-16">
      <div className="lg:col-start-1 lg:row-start-1 lg:self-end">
        <h1 className="text-display max-w-[14ch]">Tout pour la maison, {destination}.</h1>
        <p className="mt-5 max-w-xl text-lg text-white">
          Électroménager, électronique, vélos, vaisselle, meubles et articles pour bébé. Choisissez en
          ligne, envoyez votre panier sur WhatsApp&nbsp;: nous confirmons et nous livrons.
        </p>
        {/* Côte à côte quand la place suffit ; empilés et de même largeur sinon (critique 2, m35). */}
        <div className="mt-8 grid gap-3 sm:grid-flow-col sm:justify-start lg:max-w-xs lg:grid-flow-row xl:max-w-none xl:grid-flow-col">
          <ButtonLink to="/catalogue" variant="tag">
            Voir le catalogue
            <ArrowRightIcon />
          </ButtonLink>
          <WhatsAppButton
            tone="outline-light"
            label="Écrire sur WhatsApp"
            message={buildContactMessage(shop.name)}
            fullWidth
            hideWhenMissing
          />
        </div>
      </div>
      {/* Sur mobile, le visuel suit directement les boutons ; sur ordinateur, il occupe la colonne
          de droite. Sa hauteur dépend du visuel (HeroVisual) : 4:3 pour la photo. */}
      <HeroVisual className="lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center" />
      <HeroFacts />
    </div>
    </section>
  )
}
