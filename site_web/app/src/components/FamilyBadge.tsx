import { familyName } from '../data/catalogue'
import { familyTone } from './illustrations/family-tone'

// Badge de famille : pastille et nom dans la teinte de la famille (RETOURS.md, 2026-12-10).
// La couleur n'est jamais seule : le nom de la famille est écrit.

type Props = {
  familyCode: string
  className?: string
}

export function FamilyBadge({ familyCode, className = '' }: Props) {
  const tone = familyTone(familyCode)
  return (
    <p className={`flex items-start gap-1.5 text-xs font-semibold sm:text-sm ${tone.text} ${className}`}>
      <span aria-hidden="true" className={`mt-[0.3em] size-2 shrink-0 rounded-full ${tone.solid}`} />
      <span>{familyName(familyCode)}</span>
    </p>
  )
}
