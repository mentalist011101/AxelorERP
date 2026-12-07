import { Link } from 'react-router'
import { FamilyIllustration } from '../components/illustrations/FamilyIllustration'
import { ArrowRightIcon } from '../components/icons'
import { Reveal } from '../components/Reveal'
import { SectionHeading } from '../components/SectionHeading'
import { families } from '../data/catalogue'
import { formatCount } from '../lib/format'

// Les familles en cartes illustrées, chacune menant au catalogue filtré.

export function FamilyGrid() {
  if (families.length === 0) {
    return null
  }
  return (
    <section aria-labelledby="familles-titre" className="page-x section-y mx-auto max-w-content">
      <SectionHeading
        id="familles-titre"
        number="01"
        title="Nos familles"
        intro="Tout est visible d'un coup d'œil : choisissez une famille pour voir ses articles et leurs prix."
      />
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 lg:gap-6">
        {families.map((family, index) => (
          <li key={family.code}>
            <Reveal index={index} className="h-full">
              <Link
                to={`/catalogue?famille=${encodeURIComponent(family.code)}`}
                className="group flex h-full flex-col rounded-card border border-line bg-surface p-2 transition-[border-color,box-shadow] duration-200 hover:border-line-strong hover:shadow-raised"
              >
                <span className="block aspect-square overflow-hidden rounded-card bg-surface-muted">
                  <FamilyIllustration
                    familyCode={family.code}
                    className="size-full transition-transform duration-200 ease-out group-hover:-translate-y-1 group-hover:scale-[1.03] motion-reduce:transform-none"
                  />
                </span>
                <span className="flex flex-1 items-end justify-between gap-2 px-1 pt-3 pb-1 sm:px-2">
                  <span>
                    <span className="block leading-snug font-semibold">{family.name}</span>
                    <span className="mt-0.5 block text-sm text-ink-muted">
                      {formatCount(family.count, 'article', 'articles')}
                    </span>
                  </span>
                  <ArrowRightIcon className="mb-0.5 size-5 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-ink" />
                </span>
              </Link>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  )
}
