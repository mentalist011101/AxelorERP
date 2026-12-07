import { Link } from 'react-router'
import { FamilyIllustration } from '../components/illustrations/FamilyIllustration'
import { ArrowRightIcon } from '../components/icons'
import { Reveal } from '../components/Reveal'
import { SectionHeading } from '../components/SectionHeading'
import { families } from '../data/catalogue'
import { formatCount } from '../lib/format'

// Les familles en grandes tuiles colorées, comme les rayons d'un grand magasin :
// nom en grand, nombre d'articles, puis la composition de la famille (plusieurs objets).
// Chaque tuile mène au catalogue filtré.

/** Fonds des tuiles, dans l'ordre : six teintes chaudes et neutres de la charte. */
const TILE_BACKGROUNDS = [
  'bg-tile-clay',
  'bg-tile-sand',
  'bg-tile-stone',
  'bg-tile-ochre',
  'bg-tile-sage',
  'bg-tile-rose',
]

function tileBackground(index: number): string {
  const position = index % TILE_BACKGROUNDS.length
  return TILE_BACKGROUNDS[position] ?? 'bg-surface-muted'
}

export function FamilyGrid() {
  if (families.length === 0) {
    return null
  }
  return (
    <section aria-labelledby="familles-titre" className="page-x mx-auto w-full max-w-content">
      <SectionHeading
        id="familles-titre"
        number="01"
        title="Nos familles"
        intro="Choisissez une famille pour voir ses articles et leurs prix."
      />
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:gap-6">
        {families.map((family, index) => (
          <li key={family.code}>
            <Reveal index={index} className="h-full">
              <Link
                to={`/catalogue?famille=${encodeURIComponent(family.code)}`}
                className={`group relative flex h-full flex-col overflow-hidden rounded-card p-4 transition-shadow duration-200 hover:shadow-raised sm:p-6 ${tileBackground(index)}`}
              >
                <span className="pr-10 font-display text-lg leading-tight font-bold text-balance sm:text-2xl">
                  {family.name}
                </span>
                <span className="mt-1 text-sm text-ink-muted">
                  {formatCount(family.count, 'article', 'articles')}
                </span>
                <span
                  aria-hidden="true"
                  className="absolute top-3 right-3 grid size-9 place-items-center rounded-full bg-surface/70 text-ink transition-colors group-hover:bg-ink group-hover:text-bg sm:top-5 sm:right-5"
                >
                  <ArrowRightIcon className="size-4" />
                </span>
                <FamilyIllustration
                  familyCode={family.code}
                  familyName={family.name}
                  showDisc={false}
                  wide
                  className="mt-auto -mb-2 aspect-[4/3] w-full transition-transform duration-200 ease-out group-hover:-translate-y-1 group-hover:scale-[1.03] motion-reduce:transform-none sm:-mb-4"
                />
              </Link>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  )
}
