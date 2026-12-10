import { catalogue } from '../data/catalogue'
import { EmptyCatalogueNotice } from '../home/EmptyCatalogueNotice'
import { Faq } from '../home/Faq'
import { FamilyGrid } from '../home/FamilyGrid'
import { Featured } from '../home/Featured'
import { FinalCta } from '../home/FinalCta'
import { Hero } from '../home/Hero'
import { HowToOrder } from '../home/HowToOrder'
import { WhyUs } from '../home/WhyUs'
import { usePageTitle } from '../hooks/usePageTitle'

// Accueil : héros, familles, réassurance, sélection, étapes, questions, contact.
// Un seul écart entre sections, 64 px sur mobile et 96 px sur ordinateur (inspiration.md, 2.1) :
// les sections n'ont pas de marge verticale propre, c'est le conteneur qui les espace.

export function HomePage() {
  usePageTitle(null)
  const isEmpty = catalogue.products.length === 0

  return (
    <div className="flex flex-col gap-16 pb-16 lg:gap-24 lg:pb-24">
      <Hero />
      {isEmpty ? (
        <div className="page-x mx-auto w-full max-w-content">
          <EmptyCatalogueNotice />
        </div>
      ) : (
        <FamilyGrid />
      )}
      <WhyUs />
      <Featured />
      <HowToOrder />
      <Faq />
      <FinalCta />
    </div>
  )
}
