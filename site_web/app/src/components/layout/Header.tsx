import { Link, useLocation, useSearchParams } from 'react-router'
import { families } from '../../data/catalogue'
import { CartButton } from './CartButton'
import { HeaderSearch } from './HeaderSearch'
import { Logo } from './Logo'
import { SearchIcon } from '../icons'

// En-tête collant : logo, navigation (rubrique courante soulignée), recherche, panier.
// Dès 768 px, la recherche est un vrai champ (HeaderSearch) ; avant, une loupe.

/** Au-delà de 6 familles, la barre deviendrait illisible : seul « Catalogue » reste. */
const MAX_FAMILIES_IN_NAV = 6

const NAV_LINK =
  'relative inline-flex min-h-11 items-center px-1 text-sm font-semibold whitespace-nowrap transition-colors hover:text-accent-strong'
const ACTIVE_MARK =
  'after:absolute after:inset-x-1 after:bottom-1.5 after:h-0.5 after:rounded-full after:bg-accent'

function FamilyLinks() {
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const onCatalogue = location.pathname === '/catalogue'
  const activeFamily = onCatalogue ? searchParams.get('famille') : null

  if (families.length > MAX_FAMILIES_IN_NAV) {
    return null
  }
  return (
    <>
      {families.map((family) => {
        const isActive = activeFamily === family.code
        return (
          <li key={family.code} className="hidden xl:block">
            <Link
              to={`/catalogue?famille=${encodeURIComponent(family.code)}`}
              aria-current={isActive ? 'page' : undefined}
              className={`${NAV_LINK} ${isActive ? ACTIVE_MARK : ''}`}
            >
              {family.name}
            </Link>
          </li>
        )
      })}
    </>
  )
}

/**
 * « Catalogue » n'est la rubrique courante que sans filtre de famille affiché dans
 * l'en-tête : sinon c'est la famille qui l'est (un seul aria-current par page).
 */
function CatalogueLink() {
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const onCatalogue = location.pathname === '/catalogue'
  const familyInNav = searchParams.get('famille') !== null && families.length <= MAX_FAMILIES_IN_NAV
  const isCurrent = onCatalogue && !familyInNav
  // Sous 1280 px, les liens de familles sont masqués : « Catalogue » garde alors le trait.
  const markBelowXl = onCatalogue && familyInNav ? `${ACTIVE_MARK} xl:after:hidden` : ''
  const mark = isCurrent ? ACTIVE_MARK : markBelowXl
  return (
    <Link to="/catalogue" aria-current={isCurrent ? 'page' : undefined} className={`${NAV_LINK} ${mark}`}>
      Catalogue
    </Link>
  )
}

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/95 backdrop-blur supports-[backdrop-filter]:bg-bg/85">
      <div className="page-x mx-auto flex h-14 max-w-content items-center gap-2 lg:h-16">
        <Logo />
        <nav aria-label="Navigation principale" className="ml-auto lg:ml-8">
          <ul className="flex items-center gap-3">
            <li>
              <CatalogueLink />
            </li>
            <FamilyLinks />
          </ul>
        </nav>
        <div className="flex items-center gap-1 lg:ml-auto">
          <HeaderSearch />
          <Link
            to="/catalogue"
            state={{ focusSearch: true }}
            className="grid size-11 place-items-center rounded-full hover:bg-surface-muted md:hidden"
            aria-label="Rechercher un article"
          >
            <SearchIcon />
          </Link>
          <CartButton />
        </div>
      </div>
    </header>
  )
}
