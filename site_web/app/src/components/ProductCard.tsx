import { Link } from 'react-router'
import { useCart } from '../cart/cart-context'
import { familyName, hasPrice, shop } from '../data/catalogue'
import { displayName, formatAmount } from '../lib/format'
import type { Product } from '../data/types'
import type { ImageSizesKey } from '../lib/responsive-image'
import { buildPriceRequest, buildWhatsAppLink } from '../lib/whatsapp'
import { ButtonLink, ExternalButton } from './Button'
import { DeliveryNote } from './DeliveryNote'
import { ChatBubbleIcon, PlusIcon } from './icons'
import type { PhotoLoad } from './Photo'
import { ProductVisual } from './ProductVisual'

// Carte article. Toute la carte mène à la fiche (lien étiré sur le nom) ;
// le bouton « Ajouter » reste un bouton distinct, au-dessus du lien.
// Elle répond tout de suite aux questions d'achat (RETOURS.md, 2026-12-10, idées Amazon et
// IKEA) : famille en couleur, nom, prix bien visible juste sous le visuel, disponibilité, et
// délai de livraison à Yaoundé quand il est renseigné.

/**
 * Action d'un article sans prix (critique 5, m57) : « Demander le prix », à la même place que
 * « Ajouter ». Avec un numéro WhatsApp, le bouton ouvre la conversation avec la question
 * déjà écrite ; sans numéro, il mène à la fiche, qui explique comment nous joindre.
 */
function AskPriceAction({ product }: { product: Product }) {
  const question = buildPriceRequest(shop.name, product)
  const whatsAppLink = buildWhatsAppLink(shop.whatsappNumber, question)
  if (whatsAppLink === null) {
    return (
      <ButtonLink
        to={`/article/${product.slug}`}
        variant="outline"
        size="sm"
        fullWidth
        className="relative z-10"
        aria-label={`Demander le prix de ${product.name}`}
      >
        Demander le prix
      </ButtonLink>
    )
  }
  return (
    <ExternalButton
      href={whatsAppLink}
      variant="outline"
      size="sm"
      fullWidth
      className="relative z-10"
      aria-label={`Demander le prix de ${product.name} sur WhatsApp (ouvre WhatsApp dans un nouvel onglet)`}
    >
      {/* Sous sm, la carte est trop étroite pour l'icône et le texte : on garde le texte seul,
          centré ; l'icône ne se laisse jamais écraser (critique 6, m58). */}
      <ChatBubbleIcon className="hidden size-4 shrink-0 sm:block" />
      Demander le prix
    </ExternalButton>
  )
}

type Props = {
  product: Product
  /** Niveau du titre selon la page (h2 dans le catalogue, h3 sous une section). */
  headingLevel?: 'h2' | 'h3'
  /** Largeur affichée de la photo (grille ou rangée défilante). */
  imageSizes?: ImageSizesKey
  /** Chargement de la photo : « eager » ou « priority » pour la première rangée du catalogue. */
  photoLoad?: PhotoLoad
}

export function ProductCard({ product, headingLevel = 'h3', imageSizes = 'card', photoLoad = 'lazy' }: Props) {
  const { addItem } = useCart()
  const Heading = headingLevel
  const isOnOrder = product.availability === 'sur_commande'

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[1.375rem] border border-line bg-surface transition-[transform,box-shadow] duration-300 ease-soft motion-safe:hover:-translate-y-1 hover:shadow-[0_18px_36px_rgb(20_33_43/0.1)]">
      {/* Photo décorative : le nom de l'article, lien de la carte, suit juste dessous (m74). */}
      <div className="relative">
        <ProductVisual product={product} sizes={imageSizes} load={photoLoad} decorative liftOnHover flush />
        {isOnOrder ? (
          <span className="absolute bottom-2.5 left-2.5 rounded-full bg-white px-2.5 py-1 text-xs font-bold text-ink shadow-raised">
            Sur commande
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3 sm:px-4 sm:pt-3.5 sm:pb-4">
        <p className="text-[0.8125rem] font-semibold text-ink-muted">{familyName(product.category)}</p>
        <Heading className="line-clamp-2 text-[0.96875rem] leading-snug font-bold sm:text-[1.0625rem]">
          <Link
            to={`/article/${product.slug}`}
            className="after:absolute after:inset-0 after:rounded-[1.375rem] hover:underline focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-accent"
          >
            {displayName(product.name)}
          </Link>
        </Heading>
        <DeliveryNote product={product} />
        <div className="mt-auto pt-1.5">
          {hasPrice(product) ? (
            <p className="font-display text-[1.5625rem] leading-none font-extrabold tabular-nums sm:text-[1.875rem]">
              {formatAmount(product.price)}
              <small className="ml-1 font-sans text-sm font-bold">FCFA</small>
            </p>
          ) : (
            <p className="text-sm font-semibold text-ink-muted">Prix sur demande</p>
          )}
        </div>
        <div className="mt-2.5">
          {hasPrice(product) ? (
            <button
              type="button"
              className="relative z-10 flex min-h-11 w-full items-center justify-center gap-2 rounded-full border-2 border-ink font-bold transition-colors hover:bg-ink hover:text-white"
              onClick={() => addItem(product, 1)}
              aria-label={`Ajouter ${product.name} au panier`}
            >
              <PlusIcon className="size-[1.125rem]" />
              <span>
                Ajouter<span className="hidden sm:inline"> au panier</span>
              </span>
            </button>
          ) : (
            <AskPriceAction product={product} />
          )}
        </div>
      </div>
    </article>
  )
}
