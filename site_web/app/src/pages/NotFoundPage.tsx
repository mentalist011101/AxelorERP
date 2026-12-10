import { ButtonLink } from '../components/Button'
import { buttonClasses } from '../components/button-styles'
import { HomeLink } from '../components/layout/HomeLink'
import { FamilyIllustration } from '../components/illustrations/FamilyIllustration'
import { usePageTitle } from '../hooks/usePageTitle'

// Page introuvable (adresse inconnue ou article retiré du catalogue).

export function NotFoundPage({ title = 'Page introuvable' }: { title?: string }) {
  usePageTitle(title)
  return (
    <div className="page-x mx-auto flex max-w-content flex-col items-center py-16 text-center lg:py-24">
      <div className="w-40 overflow-hidden rounded-card bg-surface-muted">
        <FamilyIllustration familyCode="" className="size-full" />
      </div>
      <h1 className="text-heading mt-8">{title}</h1>
      <p className="mt-3 max-w-md text-ink-muted">
        Le lien est peut-être ancien. Tous nos articles disponibles sont dans le catalogue.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <ButtonLink to="/catalogue" variant="ink">
          Voir le catalogue
        </ButtonLink>
        <HomeLink className={buttonClasses('outline', 'md', false)}>Retour à l’accueil</HomeLink>
      </div>
    </div>
  )
}
