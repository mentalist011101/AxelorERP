import { familyBackground } from './family-tone'

// Visuel neutre d'un article sans photo ni dessin précis (critique 2, M8) :
// la couleur de sa famille, un motif abstrait (une arche et un disque, comme le décor
// du site) et le nom de la famille. Il ne représente aucun objet : on préfère dire
// « cet article est de telle famille » plutôt que montrer un objet qui pourrait être faux.

type Props = {
  familyCode: string
  familyName: string
  className?: string
}

export function NeutralVisual({ familyCode, familyName, className = '' }: Props) {
  const background = familyBackground(familyCode)
  return (
    <div aria-hidden="true" className={`@container flex flex-col justify-end ${background} ${className}`}>
      <svg
        viewBox="0 0 120 120"
        preserveAspectRatio="xMidYMid slice"
        focusable="false"
        className="absolute inset-0 size-full"
      >
        <path d="M58 132V78a32 32 0 0 1 64 0v54z" fill="var(--color-surface)" opacity="0.55" />
        <path d="M70 132V82a20 20 0 0 1 40 0v50" fill="none" stroke="var(--color-ink)" strokeWidth="1.5" opacity="0.12" />
        <circle cx="30" cy="30" r="12" fill="var(--color-surface)" opacity="0.7" />
      </svg>
      {/* Le nom n'apparaît que si la place suffit (pas sur la vignette du panier). */}
      <span className="relative hidden p-3 font-display text-sm leading-tight font-bold break-words text-ink @min-[7rem]:block @min-[10rem]:text-base @min-[14rem]:p-4 @min-[14rem]:text-xl">
        {familyName}
      </span>
    </div>
  )
}
