import { Link, useLocation, useSearchParams } from 'react-router'
import { families } from '../../data/catalogue'
import { CartButton } from './CartButton'
import { HeaderSearch } from './HeaderSearch'
import { Logo } from './Logo'
import { SearchIcon } from '../icons'

// En-tête collant : logo, recherche et panier sur la première ligne ; les rayons en pilules
// qui défilent au doigt sur la seconde. Dès 768 px, la recherche est un vrai champ
// (HeaderSearch) ; avant, une loupe.

/** Au-delà de 6 familles, la barre deviendrait illisible : seul « Catalogue » reste. */
const MAX_FAMILIES_IN_NAV = 12

/**
 * Longueur totale des noms de familles au-delà de laquelle ils ne tiennent plus à côté du
 * champ de recherche de 224 px (1 216 px utiles dès 1280 px ; les 6 familles de l'exemple
 * font 91 caractères). Au-delà, seul « Catalogue » reste, et la recherche garde sa largeur
 * (critique 7, m73 : elle ne rétrécit plus sur grand écran).
 */
const MAX_NAV_CHARACTERS = 400

/** Vrai si les liens de familles tiennent dans l'en-tête (nombre et longueur des noms). */
function familiesFitInNav(): boolean {
  if (families.length > MAX_FAMILIES_IN_NAV) {
    return false
  }
  let characterCount = 0
  for (const family of families) {
    characterCount += family.name.length
  }
  return characterCount <= MAX_NAV_CHARACTERS
}

const FAMILIES_IN_NAV = familiesFitInNav()

const NAV_LINK =
  'inline-flex min-h-10 shrink-0 items-center rounded-full px-3.5 text-[0.9375rem] font-semibold whitespace-nowrap text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink aria-[current=page]:bg-surface-muted aria-[current=page]:text-ink'

/** Rayons, en pilules qui défilent au doigt sous la barre principale. */
function FamilyLinks() {
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const onCatalogue = location.pathname === '/catalogue'
  const activeFamily = onCatalogue ? searchParams.get('famille') : null

  if (!FAMILIES_IN_NAV) {
    return null
  }
  return (
    <>
      {families.map((family) => {
        const isActive = activeFamily === family.code
        return (
          <li key={family.code}>
            <Link
              to={`/catalogue?famille=${encodeURIComponent(family.code)}`}
              aria-current={isActive ? 'page' : undefined}
              className={NAV_LINK}
            >
              {family.name}
            </Link>
          </li>
        )
      })}
    </>
  )
}

/** « Tout le catalogue » n'est la page courante que sans filtre de famille. */
function CatalogueLink() {
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const onCatalogue = location.pathname === '/catalogue'
  const familyInNav = searchParams.get('famille') !== null && FAMILIES_IN_NAV
  const isCurrent = onCatalogue && !familyInNav
  return (
    <Link to="/catalogue" aria-current={isCurrent ? 'page' : undefined} className={`${NAV_LINK} text-accent`}>
      Tout le catalogue
    </Link>
  )
}

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/90">
      <div className="page-x mx-auto max-w-content">
        <div className="flex h-16 items-center gap-3 lg:h-[4.5rem] lg:gap-7">
          <Logo />
          <HeaderSearch />
          <div className="ml-auto flex items-center gap-1 md:ml-0">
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
        <nav aria-label="Rayons" className="-mx-1 pb-2.5">
          <ul className="no-scrollbar flex gap-1 overflow-x-auto px-1">
            <li>
              <CatalogueLink />
            </li>
            <FamilyLinks />
          </ul>
        </nav>
      </div>
    </header>
  )
}
