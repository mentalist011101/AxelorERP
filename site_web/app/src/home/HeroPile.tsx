import { Link } from 'react-router'
import { Photo } from '../components/Photo'
import { featuredProducts, hasPrice, productIllustration, productPhoto } from '../data/catalogue'
import type { Product, ResponsiveImage } from '../data/types'
import { displayName, formatPrice } from '../lib/format'

// Visuel du héros quand DLEC n'a pas fourni de photo d'accueil (direction A « Étiquette ») :
// trois articles du catalogue empilés, chacun avec son étiquette de prix jaune. Chaque tuile
// mène à la fiche de l'article. Les visuels sont la vraie photo de l'article, ou à défaut sa
// photo d'illustration libre de droits : une mention le dit sous la pile.
// Sans au moins trois articles illustrés, la pile n'est pas affichée (HeroVisual garde alors
// la place vide plutôt qu'une composition bancale).

type PileItem = { product: Product; image: ResponsiveImage; isIllustrative: boolean }

/** Place, taille et inclinaison de l'étiquette de chaque tuile (grande à gauche, deux à droite). */
type Slot = { tile: string; tag: string }

const SLOTS: [Slot, Slot, Slot] = [
  {
    tile: 'left-0 top-3 w-[58%] h-[76%]',
    tag: 'bottom-6 -left-2 -rotate-6 text-xl sm:text-3xl',
  },
  {
    tile: 'right-0 top-0 w-[39%] h-[44%]',
    tag: '-bottom-3 right-2 rotate-3 text-base sm:text-lg',
  },
  {
    tile: 'right-[5%] bottom-0 w-[45%] h-[48%]',
    tag: 'top-4 -left-4 -rotate-3 text-lg sm:text-xl',
  },
]

/** Articles à prix connu qui ont un visuel photographique, la plus grande photo en premier. */
function pileItems(): PileItem[] {
  const items: PileItem[] = []
  for (const product of featuredProducts(12)) {
    if (!hasPrice(product)) {
      continue
    }
    const ownPhoto = productPhoto(product)
    const image = ownPhoto ?? productIllustration(product)
    if (image !== null) {
      items.push({ product, image, isIllustrative: ownPhoto === null })
    }
  }
  const largestFirst = [...items].sort((a, b) => b.image.width - a.image.width)
  return largestFirst.slice(0, SLOTS.length)
}

export function HeroPile({ className = '' }: { className?: string }) {
  const items = pileItems()
  if (items.length < SLOTS.length) {
    return null
  }
  const hasIllustration = items.some((item) => item.isIllustrative)
  return (
    <div className={className}>
      <ul className="relative h-[19rem] sm:h-[27rem] lg:h-[30rem]">
        {items.map((item, index) => {
          const slot: Slot = SLOTS[index] ?? SLOTS[0]
          const name = displayName(item.product.name)
          const price = formatPrice(item.product.price)
          return (
            <li key={item.product.code} className={`absolute ${slot.tile}`}>
              <Link
                to={`/article/${item.product.slug}`}
                aria-label={`${name}, ${price}`}
                className="group relative block size-full rounded-[20px] bg-white focus-visible:outline-tag"
              >
                <span className="block size-full overflow-hidden rounded-[20px]">
                  <Photo
                    image={item.image}
                    alt=""
                    sizes="hero"
                    load={index === 0 ? 'priority' : 'eager'}
                    className="size-full object-cover transition-transform duration-300 ease-out motion-safe:group-hover:scale-[1.04]"
                  />
                </span>
                <span aria-hidden="true" className={`price-tag absolute shadow-raised ${slot.tag}`}>
                  {price}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
      {hasIllustration ? <p className="mt-4 text-right text-xs text-white">Photos d'illustration</p> : null}
    </div>
  )
}
