// Styles communs des boutons. L'accent (terre cuite) est réservé à l'acte de commander.

export type ButtonVariant = 'accent' | 'ink' | 'outline' | 'outline-light' | 'disabled' | 'disabled-dark'
export type ButtonSize = 'md' | 'sm'

const BASE =
  'inline-flex items-center justify-center gap-2 rounded-full font-semibold text-center ' +
  'whitespace-nowrap transition-colors duration-200 select-none'

const VARIANTS: Record<ButtonVariant, string> = {
  accent: 'bg-accent text-white hover:bg-accent-strong active:bg-accent-strong',
  ink: 'bg-ink text-bg hover:bg-ink-muted',
  outline: 'border-[1.5px] border-ink text-ink hover:bg-ink hover:text-bg',
  'outline-light': 'border-[1.5px] border-bg text-bg hover:bg-bg hover:text-ink',
  disabled: 'border border-line bg-surface-muted text-ink-muted cursor-not-allowed',
  'disabled-dark': 'border border-on-dark-muted/40 bg-white/10 text-on-dark-muted cursor-not-allowed',
}

const SIZES: Record<ButtonSize, string> = {
  md: 'min-h-12 px-6 text-base',
  sm: 'min-h-11 px-4 text-sm',
}

export function buttonClasses(
  variant: ButtonVariant,
  size: ButtonSize,
  fullWidth: boolean,
  extra?: string,
): string {
  const parts = [BASE, VARIANTS[variant], SIZES[size]]
  if (fullWidth) {
    parts.push('w-full')
  }
  if (extra !== undefined) {
    parts.push(extra)
  }
  return parts.join(' ')
}

/**
 * Contour de focus des boutons posés sur une photo ou une vidéo (critique 7, m72) : un anneau
 * blanc collé au bouton, puis le contour encre autour. L'un des deux tranche toujours, que
 * l'image dessous soit claire ou sombre (le contour terre cuite seul se perdait sur du rouge).
 */
export const MEDIA_FOCUS_RING =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink focus-visible:ring-2 focus-visible:ring-white'

/**
 * Même double anneau, dessiné à l'intérieur : pour un bouton qui remplit un cadre à bords
 * coupés (overflow-hidden), où un contour extérieur serait invisible. Le contour encre de
 * 3 px est le vrai contour du bouton, rentré de 3 px (il passe au-dessus de la photo) ;
 * l'anneau blanc, juste à l'intérieur, est l'ombre d'un pseudo-élément posé sur la photo
 * (une ombre du bouton lui-même passerait dessous). Le bouton doit être positionné et
 * arrondi en rounded-card (16 px ; l'anneau blanc, rentré de 3 px, prend 13 px).
 */
export const MEDIA_FOCUS_RING_INSET =
  'after:pointer-events-none after:absolute after:inset-[3px] after:rounded-[13px] focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-ink focus-visible:after:shadow-[inset_0_0_0_3px_var(--color-white)]'
