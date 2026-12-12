import type { ReactNode } from 'react'

// Pictogrammes d'interface dessinés pour le site (trait 2 px, couleur du texte).
// Tous décoratifs : le libellé voisin ou l'aria-label du bouton porte le sens.

type IconProps = {
  className?: string
}

function IconBase({ className, children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className ?? 'size-5'}
    >
      {children}
    </svg>
  )
}

/** Bulle de discussion générique (pas le logo WhatsApp). */
export function ChatBubbleIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="M12 4c4.4 0 8 3 8 6.8s-3.6 6.8-8 6.8c-1 0-2-.15-2.9-.45L4.5 19l1.3-3.6C4.7 14.1 4 12.5 4 10.8 4 7 7.6 4 12 4Z" />
      <path d="M8.6 10.9h.01M12 10.9h.01M15.4 10.9h.01" strokeWidth={2.6} />
    </IconBase>
  )
}

export function BagIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="M5 8h14l-1.2 11.1a2 2 0 0 1-2 1.9H8.2a2 2 0 0 1-2-1.9L5 8Z" />
      <path d="M9 10V7a3 3 0 0 1 6 0v3" />
    </IconBase>
  )
}

export function SearchIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-4.2-4.2" />
    </IconBase>
  )
}

export function CloseIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="M6 6l12 12M18 6 6 18" />
    </IconBase>
  )
}

export function PlusIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="M12 5v14M5 12h14" />
    </IconBase>
  )
}

export function MinusIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="M5 12h14" />
    </IconBase>
  )
}

export function CheckIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </IconBase>
  )
}

export function ClockIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </IconBase>
  )
}

export function AlertIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="M12 4 3 19.5h18L12 4Z" />
      <path d="M12 10v4M12 17h.01" />
    </IconBase>
  )
}

export function QuestionIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M9.8 9.6a2.3 2.3 0 0 1 4.4.9c0 1.6-2.2 2-2.2 3.5M12 16.8h.01" />
    </IconBase>
  )
}

export function ArrowRightIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </IconBase>
  )
}

export function ChevronLeftIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="m15 5-7 7 7 7" />
    </IconBase>
  )
}

export function TrashIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="M4.5 7h15M10 4h4M6.5 7l.9 12a2 2 0 0 0 2 1.8h5.2a2 2 0 0 0 2-1.8l.9-12" />
    </IconBase>
  )
}

export function TruckIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="M3 6.5h11v9.5H3zM14 10h3.8l3.2 3.4V16h-7" />
      <circle cx="7" cy="17.5" r="1.8" />
      <circle cx="17" cy="17.5" r="1.8" />
    </IconBase>
  )
}

export function WalletIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3" />
      <path d="M4 7.5V17a2 2 0 0 0 2 2h14V8H6.5A2.5 2.5 0 0 1 4 7.5Z" />
      <path d="M16 13.5h.01" strokeWidth={2.6} />
    </IconBase>
  )
}

export function SparkIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="M12 3.5 13.9 10l6.6 2-6.6 2L12 20.5 10.1 14l-6.6-2 6.6-2L12 3.5Z" />
    </IconBase>
  )
}

export function ExternalIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="M14 5h5v5M19 5l-8 8M17 14v4a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 5 18V8.5A1.5 1.5 0 0 1 6.5 7H10" />
    </IconBase>
  )
}

/** Triangle de lecture (vignettes vidéo), plein pour rester lisible sur une photo. */
export function PlayIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="M8 5.5v13l10.5-6.5L8 5.5Z" fill="currentColor" />
    </IconBase>
  )
}

/** Deux barres de pause (boucle vidéo de l'accueil). */
export function PauseIcon({ className }: IconProps) {
  return (
    <IconBase className={className}>
      <path d="M9 6v12M15 6v12" strokeWidth={3} />
    </IconBase>
  )
}
