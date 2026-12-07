import { Link } from 'react-router'
import { families, shop } from '../../data/catalogue'
import { buildWhatsAppLink, buildContactMessage } from '../../lib/whatsapp'
import { SocialLinks } from '../SocialLinks'
import { Logo } from './Logo'

// Pied de page sombre. Chaque information n'apparaît que si elle est renseignée
// dans boutique.json : jamais de « undefined » ni de texte de remplissage.

const FOOTER_LINK = 'inline-flex min-h-11 items-center text-bg hover:text-accent-on-dark hover:underline'

function phoneHref(phone: string): string {
  return 'tel:' + phone.replace(/[^\d+]/g, '')
}

/** Vrai si au moins une coordonnée est renseignée (sinon la colonne est masquée). */
function hasAnyContact(): boolean {
  const fields = [shop.address, shop.city, shop.phoneDisplay, shop.whatsappNumber, shop.openingHours, shop.delivery]
  return fields.some((field) => field !== '')
}

function ContactList() {
  const whatsappHref = buildWhatsAppLink(shop.whatsappNumber, buildContactMessage(shop.name))
  const place = [shop.address, shop.city].filter((part) => part !== '').join(', ')

  return (
    <ul className="space-y-1 text-on-dark-muted">
      {place === '' ? null : <li className="py-2.5">{place}</li>}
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
      {shop.openingHours === '' ? null : <li className="py-2.5">{shop.openingHours}</li>}
      {shop.delivery === '' ? null : <li className="py-2.5">{shop.delivery}</li>}
    </ul>
  )
}

export function Footer() {
  const year = new Date().getFullYear()
  const owner = shop.legalName === '' ? shop.name : shop.legalName

  return (
    <footer id="pied-de-page" className="on-dark bg-ink text-bg">
      <div className="page-x mx-auto grid max-w-content gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr] lg:py-16">
        <div>
          <Logo onDark />
          {shop.slogan === '' ? null : <p className="mt-3 max-w-sm text-on-dark-muted">{shop.slogan}</p>}
          <p className="mt-3 max-w-sm text-on-dark-muted">
            Articles neufs, commande sur WhatsApp, paiement à la livraison ou par Mobile Money.
          </p>
          <SocialLinks className="mt-5" />
        </div>
        {hasAnyContact() ? (
          <div>
            <h2 className="font-display text-lg font-bold">Nous trouver</h2>
            <div className="mt-3">
              <ContactList />
            </div>
          </div>
        ) : null}
        {families.length > 0 ? (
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
        ) : null}
      </div>
      <div className="border-t border-white/10">
        <p className="page-x mx-auto max-w-content py-5 text-sm text-on-dark-muted">
          © {year} {owner} · Prix affichés en FCFA
        </p>
      </div>
    </footer>
  )
}
