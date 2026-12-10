import { catalogue, shop } from '../data/catalogue'
import type { Product } from '../data/types'
import { displayName, formatPrice } from '../lib/format'
import { LINE_WIDTH } from '../components/illustrations/line-art'

// Visuel du héros (critique 2, m37 et m28) : une commande en train de se faire.
// Des cartons de livraison devant une arche, et un téléphone où le client écrit à la
// boutique. Il ne reprend aucun dessin des tuiles ni des cartes : l'accueil ne montre plus
// trois fois les mêmes objets. L'article cité dans la conversation est un vrai article
// du catalogue, avec son vrai prix.
// Tout est décoratif (aria-hidden) : le texte du héros dit déjà la même chose.
// Plus de pastille « Paiement à la livraison » : le bandeau le dit déjà (critique 3, m40).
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

/** Arche, sol, ombre, grand carton et carton ouvert : communs aux deux cadrages. */
function CartonStack() {
  return (
    <>
      {/* L'arche et le sol débordent du cadre du dessin (overflow visible) : ils vont
          jusqu'aux bords de la scène, qui les coupe. */}
      <path d="M45 440V250a120 120 0 0 1 240 0v190z" fill="var(--color-surface)" opacity="0.5" />
      <rect x="-2000" y="440" width="4000" height="400" fill="var(--color-tile-sand)" />
      <ellipse cx="165" cy="442" rx="118" ry="7" fill="var(--color-ink)" opacity="0.08" />
      <g stroke="var(--color-ink)" style={{ strokeWidth: LINE_WIDTH }} strokeLinejoin="round" strokeLinecap="round">
        {/* Grand carton du bas, avec son adhésif et son étiquette. */}
        <rect x="70" y="320" width="190" height="120" rx="4" fill="var(--color-kraft)" />
        <rect x="150" y="320" width="30" height="120" fill="var(--color-kraft-light)" />
        <rect x="196" y="392" width="48" height="30" rx="3" fill="var(--color-surface)" />
        <path d="M204 402h32M204 412h20" fill="none" />
        {/* Carton ouvert posé dessus, rabats levés. */}
        <rect x="100" y="236" width="130" height="84" rx="4" fill="var(--color-kraft)" />
        <path d="M100 236l-26-30 44 0 26 30z" fill="var(--color-kraft-light)" />
        <path d="M230 236l26-30-44 0-26 30z" fill="var(--color-kraft-light)" />
      </g>
    </>
  )
}

/** Petit carton posé au sol, à droite de la pile (seulement quand la place suffit). */
function SmallCarton() {
  return (
    <g stroke="var(--color-ink)" style={{ strokeWidth: LINE_WIDTH }} strokeLinejoin="round" strokeLinecap="round">
      <rect x="278" y="372" width="86" height="68" rx="4" fill="var(--color-kraft)" />
      <path d="M278 392h86" fill="none" />
    </g>
  )
}

// Composition (critique 3, m39) : les cartons sont dans leur propre dessin, ancré en bas à
// gauche avec une marge fixe ; le téléphone a sa zone réservée à droite. La largeur du dessin
// est ce qui reste entre les deux : ils ne se chevauchent à aucune largeur. Le petit carton
// n'apparaît que si la scène fait au moins 36 rem (sinon il passerait sous le téléphone).
const CARTON_ZONE =
  'absolute bottom-[12%] left-(--scene-left) h-[60%] w-[calc(100cqw-var(--phone-w)-var(--phone-right)-var(--scene-left)-1rem)] overflow-visible'

function DeliveryBackdrop() {
  return (
    <>
      <svg
        viewBox="60 200 210 252"
        preserveAspectRatio="xMinYMax meet"
        focusable="false"
        className={`line-art ${CARTON_ZONE} @min-[36rem]/scene:hidden`}
      >
        <CartonStack />
      </svg>
      <svg
        viewBox="60 200 314 252"
        preserveAspectRatio="xMinYMax meet"
        focusable="false"
        className={`line-art ${CARTON_ZONE} hidden @min-[36rem]/scene:block`}
      >
        <CartonStack />
        <SmallCarton />
      </svg>
    </>
  )
}

/**
 * Troisième échange (grand écran seulement) : une question de client et une réponse qui ne
 * promet rien de plus que le bandeau du site (critique 5, m53 : plus de « livraison demain »).
 */
function deliveryExchange(): { question: string; answer: string } {
  // La question est écrite sans son « ? », ajouté avec une espace insécable à l'affichage.
  if (shop.city === '') {
    return { question: 'Je peux payer à la livraison', answer: 'Oui, ou par Mobile Money.' }
  }
  return { question: 'Vous livrez dans mon quartier', answer: `Oui, nous livrons à ${shop.city}.` }
}

const CLIENT_BUBBLE = 'ml-auto max-w-[88%] rounded-2xl rounded-br-sm bg-accent-tint px-3 py-2 text-ink'
const SHOP_BUBBLE = 'mr-auto max-w-[88%] rounded-2xl rounded-bl-sm bg-surface px-3 py-2 text-ink shadow-raised'

function ChatBubbles({ product }: { product: Product | null }) {
  const itemLine = product === null ? 'Deux articles du catalogue' : displayName(product.name)
  const priceLine = product === null ? null : `1 × ${formatPrice(product.price)}`
  const exchange = deliveryExchange()
  // La conversation est calée en bas, avec 40 px de marge (16 px restent visibles sous la
  // dernière bulle, le téléphone dépassant de 24 px sous la scène). Si le texte ne tenait pas,
  // ce sont les messages du haut qui sortiraient de l'écran, comme dans une vraie
  // conversation : jamais la dernière bulle (critique 5, m56).
  return (
    <div className="flex min-h-0 flex-1 flex-col justify-end gap-2 overflow-hidden bg-bg p-2.5 pb-10 text-xs leading-snug sm:p-3 sm:pb-10 lg:gap-3 lg:text-sm">
      <p className={CLIENT_BUBBLE}>
        Bonjour, je souhaite commander&nbsp;:
        <span className="mt-1 block font-semibold">• {itemLine}</span>
        {priceLine === null ? null : <span className="block whitespace-nowrap tabular-nums">{priceLine}</span>}
      </p>
      {/* Réponse courte : à 360 px, elle tient sur trois lignes et laisse la marge du bas. */}
      <p className={SHOP_BUBBLE}>Bien reçu, merci&nbsp;! Nous vérifions la disponibilité.</p>
      {/* Troisième échange, sur grand écran seulement, où le téléphone est plus haut :
          l'écran n'est plus à moitié vide (critique 4, m52). */}
      <p className={`${CLIENT_BUBBLE} hidden lg:block`}>{exchange.question}&nbsp;?</p>
      <p className={`${SHOP_BUBBLE} hidden lg:block`}>{exchange.answer}</p>
    </div>
  )
}

function Phone() {
  const initial = shop.name === '' ? 'D' : shop.name.charAt(0)
  const subtitle = shop.city === '' ? 'Boutique' : `Boutique · ${shop.city}`
  return (
    <div className="absolute right-(--phone-right) -bottom-6 flex h-[19rem] w-(--phone-w) flex-col overflow-hidden rounded-t-[1.75rem] border-[6px] border-b-0 border-ink bg-surface shadow-overlay sm:h-[21rem] lg:h-[26rem]">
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

/** Largeur du téléphone et marges de la scène, partagées par le téléphone et les cartons. */
const SCENE_METRICS =
  '[--phone-w:11rem] [--phone-right:0.75rem] [--scene-left:1rem] sm:[--phone-w:15rem] sm:[--phone-right:2.5rem] sm:[--scene-left:2rem] xl:[--phone-w:17rem]'

export function HeroOrderScene({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`@container/scene relative overflow-hidden rounded-card bg-tile-clay ${SCENE_METRICS} ${className}`}
    >
      <DeliveryBackdrop />
      <Phone />
    </div>
  )
}
