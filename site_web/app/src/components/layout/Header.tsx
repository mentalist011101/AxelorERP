import { Link, NavLink, useLocation, useSearchParams } from 'react-router'
import { families } from '../../data/catalogue'
import { CartButton } from './CartButton'
import { Logo } from './Logo'
import { SearchIcon } from '../icons'

// En-tête collant : logo, navigation (rubrique courante soulignée), recherche, panier.

/** Au-delà de 6 familles, la barre deviendrait illisible : seul « Catalogue » reste. */
const MAX_FAMILIES_IN_NAV = 6

const NAV_LINK =
  'relative inline-flex min-h-11 items-center px-1 text-sm font-semibold transition-colors hover:text-accent-strong'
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

function CatalogueLink() {
  const [searchParams] = useSearchParams()
  const hasFamily = searchParams.get('famille') !== null
  return (
    <NavLink
      to="/catalogue"
      end
      className={({ isActive }) => {
        // « Catalogue » n'est souligné que sans filtre : sinon c'est la famille qui l'est.
        const showMark = isActive && !hasFamily
        return `${NAV_LINK} ${showMark ? ACTIVE_MARK : ''}`
      }}
    >
      Catalogue
    </NavLink>
  )
}

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/95 backdrop-blur supports-[backdrop-filter]:bg-bg/85">
      <div className="page-x mx-auto flex h-14 max-w-content items-center gap-2 lg:h-16">
        <Logo />
        <nav aria-label="Navigation principale" className="ml-auto lg:ml-8">
          <ul className="flex items-center gap-3 xl:gap-5">
            <li>
              <CatalogueLink />
            </li>
            <FamilyLinks />
          </ul>
        </nav>
        <div className="flex items-center gap-1 lg:ml-auto">
          <Link
            to="/catalogue"
            state={{ focusSearch: true }}
            className="grid size-11 place-items-center rounded-full hover:bg-surface-muted"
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
