import { useId } from 'react'
import { shop } from '../data/catalogue'
import { buildWhatsAppLink } from '../lib/whatsapp'
import { ExternalButton } from './Button'
import { buttonClasses, type ButtonSize } from './button-styles'
import { ChatBubbleIcon } from './icons'

// Bouton « … sur WhatsApp ». Sans numéro dans boutique.json, jamais de lien wa.me vide :
// - là où la commande est attendue (fiche, panier), il reste visible mais désactivé,
//   avec la mention « Numéro WhatsApp bientôt disponible » ;
// - ailleurs (héros, bloc final, recherche vide), il est simplement masqué (hideWhenMissing),
//   pour que la page ne paraisse pas inachevée.

type Tone = 'accent' | 'outline' | 'outline-light'

type Props = {
  message: string
  label: string
  tone?: Tone
  size?: ButtonSize
  fullWidth?: boolean
  /** Classes du conteneur (le bouton et, si besoin, la mention « bientôt disponible »). */
  className?: string
  /** Sans numéro : masquer le bouton plutôt que l'afficher désactivé. */
  hideWhenMissing?: boolean
}

const WHATSAPP_MISSING_TEXT = 'Numéro WhatsApp bientôt disponible'

export function WhatsAppButton({ message, label, tone = 'outline', size = 'md', fullWidth = false, className, hideWhenMissing = false }: Props) {
  const noteId = useId()
  const href = buildWhatsAppLink(shop.whatsappNumber, message)

  if (href === null && hideWhenMissing) {
    return null
  }

  if (href === null) {
    const isDark = tone === 'outline-light'
    const classes = buttonClasses(isDark ? 'disabled-dark' : 'disabled', size, fullWidth)
    const noteClasses = isDark ? 'text-on-dark-muted' : 'text-warning'
    return (
      <div className={className}>
        <button type="button" aria-disabled="true" aria-describedby={noteId} className={classes}>
          <ChatBubbleIcon />
          {label}
        </button>
        <p id={noteId} className={`mt-2 text-sm font-medium ${noteClasses}`}>
          {WHATSAPP_MISSING_TEXT}
        </p>
      </div>
    )
  }

  return (
    <div className={className}>
      <ExternalButton href={href} variant={tone} size={size} fullWidth={fullWidth}>
        <ChatBubbleIcon />
        {label}
        <span className="sr-only"> (ouvre WhatsApp dans un nouvel onglet)</span>
      </ExternalButton>
    </div>
  )
}
