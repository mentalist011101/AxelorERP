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

export function HomePage() {
  usePageTitle(null)
  const isEmpty = catalogue.products.length === 0

  return (
    <>
      <Hero />
      {isEmpty ? (
        <div className="page-x mx-auto max-w-content pb-16">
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
    </>
  )
}
