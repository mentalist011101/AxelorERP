import { catalogue, media } from '../data/catalogue'
import { EmptyCatalogueNotice } from '../home/EmptyCatalogueNotice'
import { Faq } from '../home/Faq'
import { FamilyGrid } from '../home/FamilyGrid'
import { FamilyMarquee } from '../home/FamilyMarquee'
import { Featured } from '../home/Featured'
import { FinalCta } from '../home/FinalCta'
import { Hero } from '../home/Hero'
import { HighlightBanner } from '../home/HighlightBanner'
import { HowToOrder } from '../home/HowToOrder'
import { TikTokSection } from '../home/TikTokSection'
import { WhyUs } from '../home/WhyUs'
import { usePageTitle } from '../hooks/usePageTitle'

// Accueil : héros, bandeau des familles, mise en avant, familles, réassurance, sélection,
// vidéos TikTok, étapes, questions, contact.
// Un seul écart entre sections, 64 px sur mobile et 96 px sur ordinateur (inspiration.md, 2.1) :
// les sections n'ont pas de marge verticale propre, c'est le conteneur qui les espace.
// Le bandeau défilant colle au héros (il n'a pas l'écart d'une section).

export function HomePage() {
  usePageTitle(null)
  const isEmpty = catalogue.products.length === 0
  // La section TikTok (masquée si sa liste est vide) décale la numérotation des suivantes.
  const hasTikTok = media.tiktok.length > 0
  const howToNumber = hasTikTok ? '05' : '04'
  const faqNumber = hasTikTok ? '06' : '05'

  return (
    <div className="flex flex-col gap-16 pb-16 lg:gap-24 lg:pb-24">
      <div className="flex flex-col gap-10 lg:gap-14">
        <Hero />
        {isEmpty ? null : <FamilyMarquee />}
      </div>
      <HighlightBanner />
      {isEmpty ? (
        <div className="page-x mx-auto w-full max-w-content">
          <EmptyCatalogueNotice />
        </div>
      ) : (
        <FamilyGrid />
      )}
      <WhyUs />
      <Featured />
      <TikTokSection number="04" />
      <HowToOrder number={howToNumber} />
      <Faq number={faqNumber} />
      <FinalCta />
    </div>
  )
}
