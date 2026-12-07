import { Link } from 'react-router'
import { shop } from '../../data/catalogue'

// Logo texte : premier mot du nom en Bricolage 800, le reste plus discret
// (masqué sous 400 px pour laisser la place à la navigation).

function splitName(name: string): { first: string; rest: string } {
  const words = name.split(' ')
  const first = words[0] ?? ''
  const rest = words.slice(1).join(' ')
  return { first, rest }
}

export function Logo({ onDark = false }: { onDark?: boolean }) {
  const name = shop.name === '' ? 'DLEC' : shop.name
  const { first, rest } = splitName(name)
  const restColor = onDark ? 'text-on-dark-muted' : 'text-ink-muted'

  return (
    <Link to="/" className="inline-flex min-h-11 items-center font-display" aria-label={`${name}, accueil`}>
      <span className="flex items-baseline gap-1.5">
        <span className="text-2xl leading-none font-extrabold tracking-tight">{first}</span>
        {rest === '' ? null : (
          <span className={`hidden text-base leading-none font-semibold min-[400px]:inline ${restColor}`}>
            {rest}
          </span>
        )}
      </span>
    </Link>
  )
}
