import { shop } from '../../data/catalogue'
import type { Product } from '../../data/types'
import { buildResellerRequest, buildWhatsAppLink } from '../../lib/whatsapp'
import { ChatBubbleIcon } from '../icons'

// Lien « Prix revendeur ou en lot : nous écrire » de la fiche (RETOURS.md, 2026-12-10, idée
// Alibaba) : DLEC vend aussi aux revendeurs. Le message WhatsApp est propre à cette demande.
// Sans numéro, le lien est masqué : c'est une action secondaire, et le bloc d'achat dit déjà
// « Numéro WhatsApp bientôt disponible » juste au-dessus (critique 7, m70 : pas de doublon).

const LABEL = 'Prix revendeur ou en lot : nous écrire'

export function ResellerLink({ product }: { product: Product }) {
  const message = buildResellerRequest(shop.name, product)
  const href = buildWhatsAppLink(shop.whatsappNumber, message)

  if (href === null) {
    return null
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
