import { AnimatePresence, m } from 'motion/react'
import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { EASE_SOFT } from '../lib/motion'

// Tiroir latéral modal : plein écran sur mobile, panneau de 420 px à droite dès 640 px.
// Accessibilité : rôle dialog, focus piégé, Échap pour fermer, retour du focus
// sur le bouton d'origine, reste de la page rendu inerte.

type Props = {
  open: boolean
  onClose: () => void
  labelledBy: string
  children: ReactNode
}

const FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])'

function focusableIn(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE))
}

/** Garde le focus clavier dans le tiroir (Tab et Maj+Tab bouclent). */
function trapTab(event: KeyboardEvent, container: HTMLElement): void {
  const elements = focusableIn(container)
  const first = elements[0]
  const last = elements[elements.length - 1]
  if (first === undefined || last === undefined) {
    return
  }
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last.focus()
  }
  if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}

/** Rend la page inerte et bloque son défilement tant que le tiroir est ouvert. */
function useModalEffects(open: boolean) {
  useEffect(() => {
    if (!open) {
      return
    }
    const root = document.getElementById('root')
    const previousFocus = document.activeElement as HTMLElement | null
    root?.setAttribute('inert', '')
    document.body.style.overflow = 'hidden'
    return () => {
      root?.removeAttribute('inert')
      document.body.style.overflow = ''
      if (previousFocus !== null && previousFocus.isConnected) {
        previousFocus.focus()
      }
    }
  }, [open])
}

export function Drawer({ open, onClose, labelledBy, children }: Props) {
  const panelRef = useRef<HTMLDivElement>(null)
  useModalEffects(open)

  useEffect(() => {
    if (!open) {
      return
    }
    // Focus initial sur l'élément marqué data-autofocus (le bouton de fermeture).
    const initialTarget = panelRef.current?.querySelector<HTMLElement>('[data-autofocus]')
    initialTarget?.focus()

    function handleKeyDown(event: KeyboardEvent) {
      const panel = panelRef.current
      if (event.key === 'Escape') {
        onClose()
      }
      if (event.key === 'Tab' && panel !== null) {
        trapTab(event, panel)
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  return createPortal(
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-50" key="drawer">
          <m.div
            className="absolute inset-0 bg-ink/40"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          />
          <m.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={labelledBy}
            className="absolute inset-y-0 right-0 flex w-full flex-col bg-surface shadow-overlay sm:max-w-[420px] sm:rounded-l-drawer"
            initial={{ x: '100%', opacity: 0.6 }}
            animate={{ x: 0, opacity: 1, transition: { duration: 0.24, ease: EASE_SOFT } }}
            exit={{ x: '100%', opacity: 0, transition: { duration: 0.18, ease: EASE_SOFT } }}
          >
            {children}
          </m.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body,
  )
}
