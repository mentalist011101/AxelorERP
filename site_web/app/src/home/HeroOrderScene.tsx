import { catalogue, shop } from '../data/catalogue'
import type { Product } from '../data/types'
import { displayName, formatPrice } from '../lib/format'
import { CheckIcon } from '../components/icons'

// Visuel du héros (critique 2, m37 et m28) : une commande en train de se faire.
// Des cartons de livraison devant une arche, et un téléphone où le client écrit à la
// boutique. Il ne reprend aucun dessin des tuiles ni des cartes : l'accueil ne montre plus
// trois fois les mêmes objets. L'article cité dans la conversation est un vrai article
// du catalogue, avec son vrai prix.
// Tout est décoratif (aria-hidden) : le texte du héros dit déjà la même chose.
// SVG et HTML en ligne, aucune image à télécharger : rien ne retarde l'affichage.

/** Au-delà, le nom ne tient plus sur une ligne de la bulle : on prend un autre article. */
const MAX_EXAMPLE_NAME_LENGTH = 24

/** Premier article avec un prix et un nom court, pour l'exemple de conversation. */
function exampleProduct(): Product | null {
  for (const product of catalogue.products) {
    const hasShortName = product.name.length <= MAX_EXAMPLE_NAME_LENGTH
    if (product.price > 0 && hasShortName) {
      return product
    }
  }
  return null
}

/** Arche, sol et cartons empilés, dessinés au trait fin (2 px à toutes les tailles). */
function DeliveryBackdrop() {
  return (
    <svg
      viewBox="0 0 600 500"
      preserveAspectRatio="xMidYMax slice"
      focusable="false"
      className="absolute inset-0 size-full"
    >
      <path d="M40 500V250a170 170 0 0 1 340 0v250z" fill="var(--color-surface)" opacity="0.5" />
      <circle cx="470" cy="90" r="46" fill="var(--color-accent-tint)" />
      <rect y="440" width="600" height="60" fill="var(--color-tile-sand)" />
      <ellipse cx="190" cy="442" rx="150" ry="8" fill="var(--color-ink)" opacity="0.08" />
      <g
        stroke="var(--color-ink)"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {/* Grand carton du bas, avec son adhésif et son étiquette. */}
        <rect x="70" y="320" width="190" height="120" rx="4" fill="var(--color-kraft)" vectorEffect="non-scaling-stroke" />
        <rect x="150" y="320" width="30" height="120" fill="var(--color-kraft-light)" vectorEffect="non-scaling-stroke" />
        <rect x="196" y="392" width="48" height="30" rx="3" fill="var(--color-surface)" vectorEffect="non-scaling-stroke" />
        <path d="M204 402h32M204 412h20" fill="none" vectorEffect="non-scaling-stroke" />
        {/* Carton ouvert posé dessus, rabats levés. */}
        <rect x="100" y="236" width="130" height="84" rx="4" fill="var(--color-kraft)" vectorEffect="non-scaling-stroke" />
        <path d="M100 236l-26-30 44 0 26 30z" fill="var(--color-kraft-light)" vectorEffect="non-scaling-stroke" />
        <path d="M230 236l26-30-44 0-26 30z" fill="var(--color-kraft-light)" vectorEffect="non-scaling-stroke" />
        {/* Petit carton à droite, au sol. */}
        <rect x="272" y="372" width="86" height="68" rx="4" fill="var(--color-kraft)" vectorEffect="non-scaling-stroke" />
        <path d="M272 392h86" fill="none" vectorEffect="non-scaling-stroke" />
      </g>
    </svg>
  )
}

function ChatBubbles({ product }: { product: Product | null }) {
  const itemLine = product === null ? 'Deux articles du catalogue' : displayName(product.name)
  const priceLine = product === null ? null : `1 × ${formatPrice(product.price)}`
  return (
    <div className="flex flex-1 flex-col justify-end gap-2 bg-bg p-2.5 pb-10 text-xs leading-snug sm:p-3 sm:pb-10 lg:gap-3 lg:text-sm">
      <p className="ml-auto max-w-[88%] rounded-2xl rounded-br-sm bg-accent-tint px-3 py-2 text-ink">
        Bonjour, je souhaite commander :
        <span className="mt-1 block font-semibold">• {itemLine}</span>
        {priceLine === null ? null : <span className="block whitespace-nowrap tabular-nums">{priceLine}</span>}
      </p>
      <p className="mr-auto max-w-[88%] rounded-2xl rounded-bl-sm bg-surface px-3 py-2 text-ink shadow-raised">
        Bien reçu, merci&nbsp;! Nous vous confirmons la disponibilité et la livraison.
      </p>
    </div>
  )
}

function Phone() {
  const initial = shop.name === '' ? 'D' : shop.name.charAt(0)
  const subtitle = shop.city === '' ? 'Boutique' : `Boutique · ${shop.city}`
  return (
    <div className="absolute right-4 -bottom-6 flex h-[19rem] w-[12rem] flex-col overflow-hidden rounded-t-[1.75rem] border-[6px] border-b-0 border-ink bg-surface shadow-overlay sm:right-10 sm:h-[21rem] sm:w-60 lg:h-[26rem] lg:w-[17rem]">
      <div className="flex items-center gap-2 border-b border-line bg-surface px-3 py-2.5">
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-ink font-display text-sm font-bold text-bg">
          {initial}
        </span>
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-xs font-semibold text-ink lg:text-sm">{shop.name}</span>
          <span className="block truncate text-xs text-ink-muted">{subtitle}</span>
        </span>
      </div>
      <ChatBubbles product={exampleProduct()} />
    </div>
  )
}

export function HeroOrderScene({ className = '' }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`relative overflow-hidden rounded-card bg-tile-clay ${className}`}>
      <DeliveryBackdrop />
      <p className="absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-xs font-semibold text-ink shadow-raised sm:top-6 sm:left-6 sm:text-sm">
        <CheckIcon className="size-4 text-success" />
        Paiement à la livraison
      </p>
      <Phone />
    </div>
  )
}
