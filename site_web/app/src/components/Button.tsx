import { m } from 'motion/react'
import type { ComponentProps, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'
import { buttonClasses, type ButtonSize, type ButtonVariant } from './button-styles'

// Trois formes du même bouton : <button>, lien interne (React Router) et lien externe.

type StyleProps = {
  variant?: ButtonVariant
  size?: ButtonSize
  fullWidth?: boolean
  className?: string
  children: ReactNode
}

type ButtonProps = StyleProps &
  Omit<ComponentProps<'button'>, 'className' | 'children' | 'ref' | 'onDrag' | 'onDragStart' | 'onDragEnd' | 'onAnimationStart'>

export function Button({ variant = 'ink', size = 'md', fullWidth = false, className, children, type = 'button', ...rest }: ButtonProps) {
  const classes = buttonClasses(variant, size, fullWidth, className)
  return (
    <m.button type={type} whileTap={{ scale: 0.97 }} transition={{ duration: 0.1 }} className={classes} {...rest}>
      {children}
    </m.button>
  )
}

type ButtonLinkProps = StyleProps & Omit<LinkProps, 'className' | 'children'>

export function ButtonLink({ variant = 'ink', size = 'md', fullWidth = false, className, children, ...rest }: ButtonLinkProps) {
  const classes = buttonClasses(variant, size, fullWidth, className)
  return (
    <Link className={classes} {...rest}>
      {children}
    </Link>
  )
}

type ExternalButtonProps = StyleProps & Omit<ComponentProps<'a'>, 'className' | 'children' | 'target' | 'rel'>

/** Lien vers un autre site (WhatsApp, réseaux), ouvert dans un nouvel onglet. */
export function ExternalButton({ variant = 'ink', size = 'md', fullWidth = false, className, children, ...rest }: ExternalButtonProps) {
  const classes = buttonClasses(variant, size, fullWidth, className)
  return (
    <a className={classes} target="_blank" rel="noopener noreferrer" {...rest}>
      {children}
    </a>
  )
}
