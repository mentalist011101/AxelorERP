import { shop } from '../../data/catalogue'
import { HomeLink } from './HomeLink'

// Logo texte : premier mot du nom en Archivo 900 élargi, en bleu ; le reste plus discret
// (visuellement masqué sous 400 px pour laisser la place à la navigation,
// mais toujours lu par les lecteurs d'écran : le nom accessible contient le texte visible).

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
  const firstColor = onDark ? 'text-tag' : 'text-accent'

  return (
    <HomeLink className="inline-flex min-h-11 items-center font-display">
      <span className="flex items-baseline gap-1.5">
        <span className={`text-[1.75rem] leading-none font-black tracking-tight [font-stretch:125%] ${firstColor}`}>{first}</span>
        {rest === '' ? null : (
          <span className={`sr-only text-base leading-none font-semibold min-[400px]:not-sr-only ${restColor}`}>
            {' '}
            {rest}
          </span>
        )}
      </span>
      <span className="sr-only">, accueil</span>
    </HomeLink>
  )
}
