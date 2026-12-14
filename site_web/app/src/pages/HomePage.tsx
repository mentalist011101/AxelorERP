import { catalogue } from '../data/catalogue'
import { BoutiqueFaq } from '../home/boutique/BoutiqueFaq'
import { FamilyTiles } from '../home/boutique/FamilyTiles'
import { HeroCarousel } from '../home/boutique/HeroCarousel'
import { HowToOrderPhone } from '../home/boutique/HowToOrderPhone'
import { KitchenBundle } from '../home/boutique/KitchenBundle'
import { ProductRail } from '../home/boutique/ProductRail'
import { ResellerBand } from '../home/boutique/ResellerBand'
import { ShopWindow } from '../home/boutique/ShopWindow'
import { Spotlight } from '../home/boutique/Spotlight'
import { TrustBand } from '../home/boutique/TrustBand'
import { EmptyCatalogueNotice } from '../home/EmptyCatalogueNotice'
import { HighlightBanner } from '../home/HighlightBanner'
import { TikTokSection } from '../home/TikTokSection'
import { usePageTitle } from '../hooks/usePageTitle'

// Accueil « boutique » (refonte de décembre 2026, maquette validée par Luciano) :
// carrousel des articles phares, confiance, rayons, petits prix, lot cuisine, projecteur,
// toute la boutique, comment commander, revendeurs, questions.
// Fonds blancs (règle 60-30-10) ; seules deux bandes prennent le gris très clair.

export function HomePage() {
  usePageTitle(null)
  if (catalogue.products.length === 0) {
    return (
      <div className="bq-w bq-section">
        <EmptyCatalogueNotice />
      </div>
    )
  }
  return (
    <>
      <HeroCarousel />
      <TrustBand />
      {/* Bandeau de mise en avant et vidéos TikTok : masqués tant que boutique.json est vide. */}
      <div className="pt-12 empty:hidden">
        <HighlightBanner />
      </div>
      <FamilyTiles />
      <ProductRail />
      <KitchenBundle />
      <Spotlight />
      <ShopWindow />
      <div className="pb-16 empty:hidden">
        <TikTokSection number="" />
      </div>
      <HowToOrderPhone />
      <ResellerBand />
      <BoutiqueFaq />
    </>
  )
}
