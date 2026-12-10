import { Link } from 'react-router'
import { families, shop } from '../../data/catalogue'
import { normalizeText } from '../../lib/search'
import { buildContactMessage, buildWhatsAppLink } from '../../lib/whatsapp'
import { SocialLinks } from '../SocialLinks'
import { HomeLink } from './HomeLink'
import { Logo } from './Logo'

// Pied de page sombre : la boutique, les informations pratiques, les familles et les liens utiles.
// Chaque coordonnée n'apparaît que si elle est renseignée dans boutique.json :
// jamais de « undefined » ni de texte de remplissage.

const FOOTER_LINK = 'inline-flex min-h-11 items-center text-bg hover:text-accent-on-dark hover:underline'

function phoneHref(phone: string): string {
  return 'tel:' + phone.replace(/[^\d+]/g, '')
}

/**
 * Adresse complète : l'adresse, puis la ville seulement si l'adresse ne la contient pas déjà
 * (critique 3, m44 : pas de « Carrefour Bastos, Yaoundé, Yaoundé »). Comparaison sans accents
 * ni majuscules.
 */
function fullAddress(address: string, city: string): string {
  if (address === '') {
    return city
  }
  if (city === '') {
    return address
  }
  const addressAlreadyHasCity = normalizeText(address).includes(normalizeText(city))
  if (addressAlreadyHasCity) {
    return address
  }
  return `${address}, ${city}`
}

function PracticalInfo() {
  const whatsappHref = buildWhatsAppLink(shop.whatsappNumber, buildContactMessage(shop.name))
  const place = fullAddress(shop.address, shop.city)

  return (
    <ul className="space-y-1 text-on-dark-muted">
      {place === '' ? null : <li className="py-2.5">{place}</li>}
      <li className="py-2.5">Paiement à la livraison ou par Mobile Money</li>
      {shop.delivery === '' ? null : <li className="py-2.5">{shop.delivery}</li>}
      {shop.openingHours === '' ? null : <li className="py-2.5">{shop.openingHours}</li>}
      {shop.phoneDisplay === '' ? null : (
        <li>
          <a href={phoneHref(shop.phoneDisplay)} className={FOOTER_LINK}>
            {shop.phoneDisplay}
          </a>
        </li>
      )}
      {whatsappHref === null ? null : (
        <li>
          <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className={FOOTER_LINK}>
            Écrire sur WhatsApp<span className="sr-only"> (nouvel onglet)</span>
          </a>
        </li>
      )}
    </ul>
  )
}

function FamilyLinks() {
  if (families.length === 0) {
    return null
  }
  return (
    <nav aria-label="Familles de produits">
      <h2 className="font-display text-lg font-bold">Familles</h2>
      <ul className="mt-3">
        {families.map((family) => (
          <li key={family.code}>
            <Link to={`/catalogue?famille=${encodeURIComponent(family.code)}`} className={FOOTER_LINK}>
              {family.name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function UsefulLinks() {
  return (
    <nav aria-label="Liens utiles">
      <h2 className="font-display text-lg font-bold">Commander</h2>
      <ul className="mt-3">
        <li>
          <Link to="/catalogue" className={FOOTER_LINK}>
            Tout le catalogue
          </Link>
        </li>
        <li>
          <HomeLink hash="#commander-titre" className={FOOTER_LINK}>
            Comment commander
          </HomeLink>
        </li>
        <li>
          <HomeLink hash="#faq-titre" className={FOOTER_LINK}>
            Questions fréquentes
          </HomeLink>
        </li>
      </ul>
    </nav>
  )
}

export function Footer() {
  const year = new Date().getFullYear()
  const owner = shop.legalName === '' ? shop.name : shop.legalName

  return (
    <footer id="pied-de-page" className="on-dark bg-ink text-bg">
      <div className="page-x mx-auto grid max-w-content grid-cols-2 gap-x-6 gap-y-10 py-12 lg:grid-cols-[1.4fr_1fr_1fr_1fr] lg:gap-x-8 lg:py-16">
        <div className="col-span-2 sm:col-span-1 lg:col-span-1">
          <Logo onDark />
          {shop.slogan === '' ? null : <p className="mt-3 max-w-sm text-on-dark-muted">{shop.slogan}</p>}
          <p className="mt-3 max-w-xs text-on-dark-muted">
            Articles neufs pour toute la maison, commandés sur WhatsApp.
          </p>
          <SocialLinks className="mt-5" />
        </div>
        <div className="col-span-2 sm:col-span-1 lg:col-span-1">
          <h2 className="font-display text-lg font-bold">Infos pratiques</h2>
          <div className="mt-3">
            <PracticalInfo />
          </div>
        </div>
        <FamilyLinks />
        <UsefulLinks />
      </div>
      <div className="border-t border-white/10">
        <p className="page-x mx-auto max-w-content py-5 text-sm text-on-dark-muted">
          © {year} {owner} · Prix affichés en FCFA
        </p>
      </div>
    </footer>
  )
}
