import { Link } from 'react-router'
import { FamilyIllustration } from '../components/illustrations/FamilyIllustration'
import { familyBackground } from '../components/illustrations/family-tone'
import { ArrowRightIcon } from '../components/icons'
import { Reveal } from '../components/Reveal'
import { SectionHeading } from '../components/SectionHeading'
import { families, type Family } from '../data/catalogue'
import { formatCount } from '../lib/format'

// Les familles en grandes tuiles colorées, comme les rayons d'un grand magasin.
// Chaque tuile mène au catalogue filtré.
//
// Mise en page (critique 2, M7 : aucun texte ne doit passer sous la flèche) :
// - sous 640 px, une tuile par ligne, en liste : le texte à gauche, le dessin à droite ;
// - au-delà, des tuiles verticales : le nom, puis le dessin.
// Dans les deux cas, le nom a toute la largeur de sa colonne : la flèche est sur la ligne
// du nombre d'articles, jamais à côté du nom. Le nom passe à la ligne au besoin, et un
// mot plus long que la colonne (nom de famille inconnu) est coupé plutôt que de déborder.
// En tuile verticale, la ligne « nombre + flèche » est calée en bas de la tuile, sous le
// dessin (critique 3, m46) : les flèches d'une même rangée restent alignées, que le nom
// tienne sur une ou deux lignes. Le bloc texte passe alors en « display: contents » et
// l'ordre visuel (nom, dessin, nombre) est donné par « order ».

function FamilyTile({ family, index }: { family: Family; index: number }) {
  const background = familyBackground(family.code)
  return (
    <Reveal index={index} className="h-full">
      <Link
        to={`/catalogue?famille=${encodeURIComponent(family.code)}`}
        className={`group flex h-full items-center gap-3 overflow-hidden rounded-card p-4 transition-shadow duration-200 hover:shadow-raised sm:flex-col sm:items-stretch sm:gap-4 sm:p-6 ${background}`}
      >
        <span className="flex min-w-0 flex-1 flex-col self-stretch sm:contents">
          <span
            data-tile-part="title"
            className="font-display text-lg leading-tight font-bold break-words text-balance sm:order-1 sm:text-xl lg:text-2xl"
          >
            {family.name}
          </span>
          <span className="mt-auto flex items-center justify-between gap-2 pt-2 sm:order-3 sm:mt-0 sm:pt-0">
            <span data-tile-part="count" className="text-sm text-ink-muted">
              {formatCount(family.count, 'article', 'articles')}
            </span>
            <span
              aria-hidden="true"
              data-tile-part="arrow"
              className="grid size-9 shrink-0 place-items-center rounded-full bg-surface/70 text-ink transition-colors group-hover:bg-ink group-hover:text-bg"
            >
              <ArrowRightIcon className="size-4" />
            </span>
          </span>
        </span>
        <FamilyIllustration
          familyCode={family.code}
          familyName={family.name}
          showDisc={false}
          wide
          className="aspect-[5/3] w-[44%] max-w-48 shrink-0 transition-transform duration-200 ease-out group-hover:-translate-y-1 group-hover:scale-[1.03] motion-reduce:transform-none sm:order-2 sm:mt-auto sm:w-full sm:max-w-none"
        />
      </Link>
    </Reveal>
  )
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
      <ul className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:gap-6">
        {families.map((family, index) => (
          <li key={family.code}>
            <FamilyTile family={family} index={index} />
          </li>
        ))}
      </ul>
    </section>
  )
}
