import { ButtonLink } from '../components/Button'
import { FamilyIllustration } from '../components/illustrations/FamilyIllustration'
import { ArrowRightIcon } from '../components/icons'
import { WhatsAppButton } from '../components/WhatsAppButton'
import { catalogue, families, shop } from '../data/catalogue'
import { buildContactMessage } from '../lib/whatsapp'

// Héros : promesse, deux actions, chiffres réels du catalogue et vitrine des six familles.
// Aucune animation au chargement (inspiration.md, 2.5).

/** Disposition de la vitrine : une grande tuile (2 × 2) puis cinq petites. */
const MOSAIC: { code: string; className: string }[] = [
  { code: 'VEL', className: 'col-span-2 row-span-2' },
  { code: 'GEM', className: '' },
  { code: 'ELE', className: '' },
  { code: 'VAI', className: '' },
  { code: 'MEU', className: '' },
  { code: 'BEB', className: '' },
]

function HeroMosaic() {
  return (
    <div aria-hidden="true" className="mx-auto grid w-full max-w-lg grid-cols-3 grid-rows-3 gap-2 sm:gap-3 lg:max-w-none">
      {MOSAIC.map((tile) => (
        <div key={tile.code} className={`overflow-hidden rounded-card bg-surface-muted ${tile.className}`}>
          <FamilyIllustration familyCode={tile.code} className="size-full" />
        </div>
      ))}
    </div>
  )
}

function HeroFacts() {
  const productCount = catalogue.products.length
  if (productCount === 0) {
    return null
  }
  const facts = [
    { value: String(families.length), label: families.length > 1 ? 'familles' : 'famille' },
    { value: String(productCount), label: productCount > 1 ? 'articles' : 'article' },
    { value: '100 %', label: 'neufs' },
  ]
  return (
    <dl className="mt-10 grid max-w-md grid-cols-3 gap-4 border-t border-line pt-6">
      {facts.map((fact) => (
        <div key={fact.label} className="flex flex-col-reverse">
          <dt className="mt-1 text-sm text-ink-muted">{fact.label}</dt>
          <dd className="font-display text-3xl font-extrabold">{fact.value}</dd>
        </div>
      ))}
    </dl>
  )
}

export function Hero() {
  const destination = shop.city === '' ? 'livré chez vous' : `livré à ${shop.city}`

  return (
    <section className="page-x mx-auto grid max-w-content gap-10 pt-8 pb-16 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-16 lg:pt-16 lg:pb-24">
      <div>
        <p className="text-sm font-semibold text-ink-muted">Articles neufs · Commande sur WhatsApp</p>
        <h1 className="text-display mt-3 max-w-[18ch]">Du neuf pour toute la maison, {destination}.</h1>
        <p className="mt-5 max-w-xl text-lg text-ink-muted">
          Électroménager, électronique, vélos, vaisselle, meubles et articles pour bébé. Choisissez en
          ligne, commandez sur WhatsApp, payez à la livraison ou par Mobile Money.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-start">
          <ButtonLink to="/catalogue" variant="ink">
            Voir le catalogue
            <ArrowRightIcon />
          </ButtonLink>
          <WhatsAppButton tone="outline" label="Commander sur WhatsApp" message={buildContactMessage(shop.name)} fullWidth />
        </div>
        <HeroFacts />
      </div>
      <HeroMosaic />
    </section>
  )
}
