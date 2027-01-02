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

/**
 * Longueur totale des noms de familles au-delà de laquelle ils ne tiennent plus à côté du
 * champ de recherche de 224 px (1 216 px utiles dès 1280 px ; les 6 familles de l'exemple
 * font 91 caractères). Au-delà, seul « Catalogue » reste, et la recherche garde sa largeur
 * (critique 7, m73 : elle ne rétrécit plus sur grand écran).
 */
const MAX_NAV_CHARACTERS = 96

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
  'relative inline-flex min-h-11 items-center px-1 text-sm font-semibold whitespace-nowrap transition-colors [font-stretch:92%] hover:text-accent'
const ACTIVE_MARK =
  'after:absolute after:inset-x-1 after:bottom-1.5 after:h-[3px] after:rounded-full after:bg-accent'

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
  const familyInNav = searchParams.get('famille') !== null && FAMILIES_IN_NAV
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
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/90">
      <div className="page-x mx-auto flex h-16 max-w-content items-center gap-2 lg:h-[4.5rem]">
        <Logo />
        {/* Écarts resserrés dès 1280 px (liens de familles visibles) : la recherche garde ses 224 px. */}
        <nav aria-label="Navigation principale" className="ml-auto lg:ml-8 xl:ml-6">
          <ul className="flex items-center gap-3 xl:gap-1.5">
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
