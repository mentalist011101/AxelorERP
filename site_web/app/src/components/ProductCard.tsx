import { Link } from 'react-router'
import { useCart } from '../cart/cart-context'
import { hasPrice, shop } from '../data/catalogue'
import { displayName } from '../lib/format'
import type { Product } from '../data/types'
import type { ImageSizesKey } from '../lib/responsive-image'
import { buildPriceRequest, buildWhatsAppLink } from '../lib/whatsapp'
import { AvailabilityBadge } from './AvailabilityBadge'
import { Button, ButtonLink, ExternalButton } from './Button'
import { DeliveryNote } from './DeliveryNote'
import { FamilyBadge } from './FamilyBadge'
import { ChatBubbleIcon, PlusIcon } from './icons'
import type { PhotoLoad } from './Photo'
import { Price } from './Price'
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

  return (
    <article className="group relative flex h-full flex-col">
      {/* Photo décorative : le nom de l'article, lien de la carte, suit juste dessous (m74).
          L'étiquette de prix déborde à gauche du visuel, comme une étiquette accrochée. */}
      <div className="relative">
        <ProductVisual product={product} sizes={imageSizes} load={photoLoad} decorative liftOnHover />
        <Price
          product={product}
          asTag
          className="absolute bottom-3 -left-1.5 -rotate-3 text-base shadow-raised sm:text-xl"
        />
      </div>
      <div className="flex flex-1 flex-col gap-2 pt-3">
        <FamilyBadge familyCode={product.category} />
        <Heading className="line-clamp-2 text-base leading-snug font-bold group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4 sm:text-lg">
          <Link
            to={`/article/${product.slug}`}
            className="after:absolute after:inset-0 after:rounded-card focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-accent"
          >
            {displayName(product.name)}
          </Link>
        </Heading>
        <div className="mt-auto flex flex-col items-start gap-3 pt-1">
          <div className="flex flex-col items-start gap-1.5">
            <AvailabilityBadge availability={product.availability} />
            <DeliveryNote product={product} />
          </div>
          {hasPrice(product) ? (
            <Button
              variant="accent"
              size="sm"
              fullWidth
              className="relative z-10"
              onClick={() => addItem(product, 1)}
              aria-label={`Ajouter ${product.name} au panier`}
            >
              <PlusIcon className="size-4" />
              <span>
                Ajouter<span className="hidden sm:inline"> au panier</span>
              </span>
            </Button>
          ) : (
            <AskPriceAction product={product} />
          )}
        </div>
      </div>
    </article>
  )
}
