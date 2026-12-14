import { Link } from 'react-router'
import { ArrowRightIcon } from '../components/icons'
import { catalogue, findFamily, findProductByCode, shop } from '../data/catalogue'

// Bandeau de mise en avant de l'accueil (RETOURS.md, 2026-12-10, idée Oraimo) : une phrase
// choisie par la boutique dans boutique.json (« mise_en_avant »), avec un lien vers un
// article, une famille, ou à défaut le catalogue. Masqué tant que le texte est vide.
// Aucun badge « Promo » ni « Nouveau » n'est inventé : le site n'a pas ces données.

type Target = { to: string; label: string }

/** Destination du bandeau : l'article s'il existe, sinon la famille, sinon le catalogue. */
function highlightTarget(): Target {
  const highlight = shop.highlight
  const product = findProductByCode(highlight.productCode)
  if (product !== undefined) {
    return { to: `/article/${product.slug}`, label: 'Voir l’article' }
  }
  const family = findFamily(highlight.familyCode === '' ? null : highlight.familyCode)
  if (family !== undefined) {
    return { to: `/catalogue?famille=${encodeURIComponent(family.code)}`, label: 'Voir les articles' }
  }
  return { to: '/catalogue', label: 'Voir le catalogue' }
}

export function HighlightBanner() {
  const text = shop.highlight.text
  if (text === '' || catalogue.products.length === 0) {
    return null
  }
  const target = highlightTarget()
  return (
    <section aria-label="À la une" className="page-x mx-auto w-full max-w-content">
      <Link
        to={target.to}
        className="group flex flex-col gap-3 rounded-card bg-tag px-5 py-5 text-ink sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:py-6"
      >
        <span>
          <span className="block text-sm font-bold text-ink">À la une</span>
          <span className="mt-1 block font-display text-xl font-black text-balance [font-stretch:108%] sm:text-2xl">{text}</span>
        </span>
        <span className="inline-flex shrink-0 items-center gap-2 font-semibold whitespace-nowrap underline-offset-4 group-hover:underline">
          {target.label}
          <ArrowRightIcon className="size-4" />
        </span>
      </Link>
    </section>
  )
}
