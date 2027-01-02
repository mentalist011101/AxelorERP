import { Link } from 'react-router'
import { families } from '../../data/catalogue'
import { ButtonLink } from '../Button'
import { BagIcon } from '../icons'

// Panier vide : une phrase et les familles, plutôt qu'un écran blanc.

export function EmptyCart({ onNavigate }: { onNavigate: () => void }) {
  return (
    <div className="py-6 text-center">
      <span className="mx-auto grid size-16 place-items-center rounded-full bg-surface-muted text-ink-muted">
        <BagIcon className="size-7" />
      </span>
      <p className="mt-4 font-display text-xl font-bold">Votre panier est vide</p>
      <p className="mt-1 text-ink-muted">Parcourez nos familles pour trouver votre article.</p>
      {families.length > 0 ? (
        <ul className="mt-6 flex flex-wrap justify-center gap-2">
          {families.map((family) => (
            <li key={family.code}>
              <Link
                to={`/catalogue?famille=${encodeURIComponent(family.code)}`}
                onClick={onNavigate}
                className="inline-flex min-h-11 items-center rounded-full border border-line bg-bg px-4 text-sm font-semibold hover:border-line-strong"
              >
                {family.name}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      <ButtonLink to="/catalogue" onClick={onNavigate} variant="ink" className="mt-6">
        Voir le catalogue
      </ButtonLink>
    </div>
  )
}
