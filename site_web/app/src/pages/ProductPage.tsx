import { Link, useParams } from 'react-router'
import { AvailabilityBadge } from '../components/AvailabilityBadge'
import { ChevronLeftIcon } from '../components/icons'
import { ProductGrid } from '../components/ProductGrid'
import { BuyBox } from '../components/product/BuyBox'
import { ProductReassurance } from '../components/product/ProductReassurance'
import { StickyBuyBar } from '../components/product/StickyBuyBar'
import { Price } from '../components/Price'
import { ProductVisual } from '../components/ProductVisual'
import { familyName, findProductBySlug, relatedProducts } from '../data/catalogue'
import type { Product } from '../data/types'
import { usePageTitle } from '../hooks/usePageTitle'
import { NotFoundPage } from './NotFoundPage'

// Fiche article : visuel à gauche, colonne d'achat collante à droite (dès 1024 px).

const BUY_BOX_ID = 'bloc-achat'

function Breadcrumb({ product }: { product: Product }) {
  const familyLink = `/catalogue?famille=${encodeURIComponent(product.category)}`
  return (
    <nav aria-label="Fil d'Ariane" className="text-sm">
      {/* Mobile : un seul lien de retour vers la famille. */}
      <Link to={familyLink} className="inline-flex min-h-11 items-center gap-1 font-semibold hover:underline sm:hidden">
        <ChevronLeftIcon className="size-4" />
        {familyName(product.category)}
      </Link>
      <ol className="hidden flex-wrap items-center gap-2 text-ink-muted sm:flex">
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
          {product.name}
        </li>
      </ol>
    </nav>
  )
}

function ProductDetails({ product }: { product: Product }) {
  return (
    <div>
      <Link
        to={`/catalogue?famille=${encodeURIComponent(product.category)}`}
        className="text-sm font-semibold text-ink-muted hover:text-ink hover:underline"
      >
        {familyName(product.category)}
      </Link>
      <h1 className="mt-2 font-display text-3xl leading-tight font-extrabold lg:text-4xl">{product.name}</h1>
      <p className="mt-2 text-sm text-ink-muted">Réf. {product.code}</p>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Price product={product} className="text-[1.75rem] leading-none font-bold" />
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

export function ProductPage() {
  const { slug = '' } = useParams()
  const product = findProductBySlug(slug)
  usePageTitle(product === undefined ? 'Article introuvable' : product.name)

  if (product === undefined) {
    return <NotFoundPage title="Cet article n'est plus au catalogue" />
  }

  return (
    <div className="page-x mx-auto max-w-content pt-4 pb-16 lg:pt-8 lg:pb-24">
      <Breadcrumb product={product} />
      <div className="mt-4 grid gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
        <ProductVisual product={product} shape="wide" eager className="lg:sticky lg:top-24 lg:self-start" />
        <div>
          <ProductDetails product={product} />
          <BuyBox key={product.code} product={product} id={BUY_BOX_ID} />
          <ProductReassurance />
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
      <StickyBuyBar product={product} buyBoxId={BUY_BOX_ID} />
    </div>
  )
}
