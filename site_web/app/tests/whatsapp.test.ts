// Test des messages WhatsApp (src/lib/whatsapp.ts). Lancé par « npm run test:whatsapp ».
// Chaque cas compare le message produit au texte attendu, puis vérifie que le lien wa.me
// le transporte intact (encodeURIComponent, puis décodage).

import type { Product } from '../src/data/types'
import { buildPriceRequest, buildResellerRequest, buildWhatsAppLink } from '../src/lib/whatsapp'

const bicycle: Product = {
  code: 'VEL-001',
  slug: 'vel-001',
  name: 'Vélo adulte',
  category: 'VEL',
  price: 85000,
  availability: 'en_stock',
  description: null,
}

type TestCase = { label: string; actual: string; expected: string }

const resellerMessage = buildResellerRequest('DLEC Company', bicycle)
const resellerLink = buildWhatsAppLink('+237 690 00 00 00', resellerMessage) ?? ''
const linkPrefix = 'https://wa.me/237690000000?text='
const decodedText = decodeURIComponent(resellerLink.slice(linkPrefix.length))

const cases: TestCase[] = [
  {
    label: 'message revendeur',
    actual: resellerMessage,
    expected:
      'Bonjour DLEC Company, je suis revendeur.\n' +
      'Article : Vélo adulte (réf. VEL-001)\n' +
      'Pouvez-vous m’indiquer votre prix revendeur ou en lot ?\n' +
      'Quantité envisagée : ',
  },
  {
    label: 'message revendeur sans nom de boutique',
    actual: buildResellerRequest('', bicycle).split('\n')[0] ?? '',
    expected: 'Bonjour, je suis revendeur.',
  },
  {
    label: 'le revendeur et la demande de prix sont deux messages différents',
    actual: String(resellerMessage === buildPriceRequest('DLEC Company', bicycle)),
    expected: 'false',
  },
  { label: 'préfixe du lien wa.me', actual: resellerLink.slice(0, linkPrefix.length), expected: linkPrefix },
  { label: 'message transporté intact par le lien', actual: decodedText, expected: resellerMessage },
  { label: 'aucun lien sans numéro', actual: String(buildWhatsAppLink('', resellerMessage)), expected: 'null' },
]

let failureCount = 0
for (const testCase of cases) {
  if (testCase.actual !== testCase.expected) {
    failureCount += 1
    console.error(`ÉCHEC  ${testCase.label} :\n  attendu ${JSON.stringify(testCase.expected)}\n  obtenu  ${JSON.stringify(testCase.actual)}`)
  }
}

const passedCount = cases.length - failureCount
console.info(`[test:whatsapp] ${passedCount} cas réussis sur ${cases.length}`)
if (failureCount > 0) {
  process.exitCode = 1
}
