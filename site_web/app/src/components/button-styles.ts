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
