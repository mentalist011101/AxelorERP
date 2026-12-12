import { shop } from '../../data/catalogue'
import type { Product } from '../../data/types'
import { buildResellerRequest, buildWhatsAppLink, WHATSAPP_MISSING_TEXT } from '../../lib/whatsapp'
import { ChatBubbleIcon } from '../icons'

// Lien « Prix revendeur ou en lot : nous écrire » de la fiche (RETOURS.md, 2026-12-10, idée
// Alibaba) : DLEC vend aussi aux revendeurs. Le message WhatsApp est propre à cette demande.
// Sans numéro, le lien n'existe pas : le texte reste, grisé, avec la mention habituelle.

const LABEL = 'Prix revendeur ou en lot : nous écrire'

export function ResellerLink({ product }: { product: Product }) {
  const message = buildResellerRequest(shop.name, product)
  const href = buildWhatsAppLink(shop.whatsappNumber, message)

  if (href === null) {
    return (
      <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-muted">
        <ChatBubbleIcon className="size-4 shrink-0" />
        <span>{LABEL}</span>
        <span className="font-medium text-warning">({WHATSAPP_MISSING_TEXT})</span>
      </p>
    )
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink"
    >
      <ChatBubbleIcon className="size-4 shrink-0" />
      {LABEL}
      <span className="sr-only"> (ouvre WhatsApp dans un nouvel onglet)</span>
    </a>
  )
}
