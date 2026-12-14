import { Link } from 'react-router'
import { FamilyIllustration } from '../components/illustrations/FamilyIllustration'
import { familyTone } from '../components/illustrations/family-tone'
import { ArrowRightIcon } from '../components/icons'
import { Photo } from '../components/Photo'
import { Reveal } from '../components/Reveal'
import { SectionHeading } from '../components/SectionHeading'
import { families, familyIllustration, familyPhoto, type Family } from '../data/catalogue'
import { formatCount } from '../lib/format'

// Les familles en grandes tuiles colorées, comme les rayons d'un grand magasin : aplat franc
// de la famille, texte blanc (5:1 au moins), et la photo de la famille, ou à défaut une photo
// d'illustration d'un de ses articles, ou à défaut son dessin.
// Chaque tuile mène au catalogue filtré. Chaque famille a sa teinte (fond de la tuile, flèche
// au survol) ; son visuel est sa photo si public/familles/<CODE>.webp existait au build,
// sinon son dessin (RETOURS.md, 2026-12-10).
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

/** Place du visuel : 44 % de la tuile en liste (mobile), toute la largeur en tuile verticale. */
const VISUAL_BOX = 'aspect-[5/3] w-[44%] max-w-48 shrink-0 sm:order-2 sm:mt-auto sm:w-full sm:max-w-none'

/**
 * Zoom léger au survol, sans déplacer la mise en page. Seulement avec motion-safe : coupé
 * si l'on réduit les animations (critique 7, M13 : « transform-none » n'annulait pas la
 * propriété CSS « scale » écrite par Tailwind 4).
 */
const HOVER_ZOOM = 'transition-transform duration-300 ease-out'
const DRAWING_HOVER = 'motion-safe:group-hover:-translate-y-1 motion-safe:group-hover:scale-[1.03]'
const PHOTO_HOVER = 'motion-safe:group-hover:scale-[1.05]'

function FamilyVisual({ family }: { family: Family }) {
  const photo = familyPhoto(family.code) ?? familyIllustration(family.code)
  if (photo === null) {
    return (
      <FamilyIllustration
        familyCode={family.code}
        familyName={family.name}
        showDisc={false}
        wide
        className={`${VISUAL_BOX} ${HOVER_ZOOM} ${DRAWING_HOVER}`}
      />
    )
  }
  // La photo grossit dans son cadre arrondi, qui la coupe : la tuile ne bouge pas.
  return (
    <span className={`block overflow-hidden rounded-field ring-4 ring-white/15 ${VISUAL_BOX}`}>
      <Photo image={photo} alt="" sizes="family" className={`size-full object-cover ${HOVER_ZOOM} ${PHOTO_HOVER}`} />
    </span>
  )
}

function FamilyTile({ family, index }: { family: Family; index: number }) {
  const tone = familyTone(family.code)
  const background = `${tone.solid} text-white`
  return (
    <Reveal index={index} className="h-full">
      <Link
        to={`/catalogue?famille=${encodeURIComponent(family.code)}`}
        className={`group flex h-full items-center gap-3 overflow-hidden rounded-card p-4 transition-shadow duration-200 hover:shadow-raised sm:flex-col sm:items-stretch sm:gap-4 sm:p-6 ${background}`}
      >
        <span className="flex min-w-0 flex-1 flex-col self-stretch sm:contents">
          <span
            data-tile-part="title"
            className="font-display text-lg leading-tight font-black break-words text-balance [font-stretch:110%] sm:order-1 sm:text-xl lg:text-2xl"
          >
            {family.name}
          </span>
          <span className="mt-auto flex items-center justify-between gap-2 pt-2 sm:order-3 sm:mt-0 sm:pt-0">
            <span data-tile-part="count" className="text-sm font-semibold text-white">
              {formatCount(family.count, 'article', 'articles')}
            </span>
            <span
              aria-hidden="true"
              data-tile-part="arrow"
              className="grid size-9 shrink-0 place-items-center rounded-full bg-white text-ink transition-colors group-hover:bg-tag"
            >
              <ArrowRightIcon className="size-4" />
            </span>
          </span>
        </span>
        <FamilyVisual family={family} />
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
        title="Nos rayons"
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
