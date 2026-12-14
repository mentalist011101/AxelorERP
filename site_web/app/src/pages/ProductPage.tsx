import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { AvailabilityBadge } from '../components/AvailabilityBadge'
import { ChevronLeftIcon } from '../components/icons'
import { ProductGrid } from '../components/ProductGrid'
import { BuyBox } from '../components/product/BuyBox'
import { ProductReassurance } from '../components/product/ProductReassurance'
import { ResellerLink } from '../components/product/ResellerLink'
import { StickyBuyBar } from '../components/product/StickyBuyBar'
import { Price } from '../components/Price'
import { ProductVisual } from '../components/ProductVisual'
import { familyName, findProductBySlug, productIllustration, productPhoto, relatedProducts } from '../data/catalogue'
import type { Product } from '../data/types'
import { usePageTitle } from '../hooks/usePageTitle'
import { displayName } from '../lib/format'
import { NotFoundPage } from './NotFoundPage'

// Fiche article : visuel à gauche, colonne d'achat à droite (dès 768 px) ; sur mobile, l'un sous l'autre.

const BUY_BOX_ID = 'bloc-achat'

/** Lien de retour (mobile) et fil d'Ariane (dès 640 px) : la famille n'est citée qu'ici. */
function Breadcrumb({ product }: { product: Product }) {
  const familyLink = `/catalogue?famille=${encodeURIComponent(product.category)}`
  return (
    <nav aria-label="Fil d’Ariane" className="text-sm">
      {/* Mobile : un seul lien de retour vers la famille. */}
      <Link to={familyLink} className="-ml-1 inline-flex min-h-11 items-center gap-1 px-1 font-semibold hover:underline sm:hidden">
        <ChevronLeftIcon className="size-4" />
        {familyName(product.category)}
      </Link>
      <ol className="hidden flex-wrap items-center gap-x-2 text-ink-muted sm:flex">
        <li>
          <Link to="/catalogue" className="inline-flex min-h-11 items-center hover:text-ink hover:underline">
            Catalogue
          </Link>
        </li>
        <li aria-hidden="true">›</li>
        <li>
          <Link to={familyLink} className="inline-flex min-h-11 items-center hover:text-ink hover:underline">
            {familyName(product.category)}
          </Link>
        </li>
        <li aria-hidden="true">›</li>
        <li aria-current="page" className="font-semibold text-ink">
          {displayName(product.name)}
        </li>
      </ol>
    </nav>
  )
}

function ProductDetails({ product }: { product: Product }) {
  return (
    <div>
      <h1 className="font-display text-[2.75rem] leading-none font-black text-balance lg:text-[4.5rem]">
        {displayName(product.name)}
      </h1>
      <p className="mt-2 text-sm text-ink-muted">Réf. {product.code}</p>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Price product={product} asTag className="text-[3rem] leading-none text-ink lg:text-[4.25rem]" />
        <AvailabilityBadge availability={product.availability} long />
      </div>
    </div>
  )
}

function Related({ product }: { product: Product }) {
  const related = relatedProducts(product)
  if (related.length === 0) {
    return null
  }
  return (
    <section aria-labelledby="meme-famille-titre" className="mt-16 lg:mt-24">
      <h2 id="meme-famille-titre" className="text-heading mb-6">
        Dans la même famille
      </h2>
      <ProductGrid products={related} />
    </section>
  )
}

/**
 * Contenu de la fiche. La quantité choisie est gardée ici, une seule fois,
 * et partagée par le bloc d'achat et la barre collante (critique 1, M5).
 */
function ProductView({ product }: { product: Product }) {
  const [quantity, setQuantity] = useState(1)

  return (
    <div className="page-x mx-auto max-w-content pt-2 pb-16 lg:pt-6 lg:pb-24">
      <Breadcrumb product={product} />
      <div className="mt-2 grid gap-6 sm:mt-4 md:grid-cols-2 md:gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
        <div className="md:sticky md:top-24 md:self-start">
          <ProductVisual product={product} shape="wide" sizes="product" load="priority" className="max-h-[60vh] md:max-h-none" />
          {productPhoto(product) === null && productIllustration(product) !== null ? (
            <p className="mt-2 text-sm text-ink-muted">
              Photo d'illustration&nbsp;: l'article livré peut être d'une autre marque ou d'un autre modèle.
              Demandez-nous une photo réelle sur WhatsApp.
            </p>
          ) : null}
        </div>
        <div>
          <ProductDetails product={product} />
          <BuyBox product={product} id={BUY_BOX_ID} quantity={quantity} onQuantityChange={setQuantity} />
          <ResellerLink product={product} />
          <ProductReassurance product={product} />
          {product.description === null ? null : (
            <section aria-labelledby="description-titre" className="mt-8 border-t border-line pt-6">
              <h2 id="description-titre" className="font-display text-xl font-bold">
                Description
              </h2>
              <p className="mt-3 whitespace-pre-line text-ink-muted">{product.description}</p>
            </section>
          )}
        </div>
      </div>
      <Related product={product} />
      <StickyBuyBar product={product} buyBoxId={BUY_BOX_ID} quantity={quantity} />
    </div>
  )
}

export function ProductPage() {
  const { slug = '' } = useParams()
  const product = findProductBySlug(slug)
  usePageTitle(product === undefined ? 'Article introuvable' : product.name)

  if (product === undefined) {
    return <NotFoundPage title="Cet article n’est plus au catalogue" />
  }

  // La clé remet la quantité à 1 quand on passe d'une fiche à une autre.
  return <ProductView key={product.code} product={product} />
}
