// Test de la reconnaissance du dessin d'un article (src/data/object-types.ts, critique 3, M9).
// Lancé par « npm run test:types ». Chaque cas de object-types.cases.json donne un nom
// d'article, sa famille et le dessin attendu (null = motif de la famille, sans objet).

import { resolveFamilyKey } from '../src/data/family-key'
import { detectObjectType } from '../src/data/object-types'
import casesFile from './object-types.cases.json'

type TestCase = {
  name: string
  family: string
  expected: string | null
  source: string
}

const cases: TestCase[] = casesFile.cases

let failureCount = 0
for (const testCase of cases) {
  // Étape 1 : la famille est reconnue par son code, comme dans le site.
  const familyKey = resolveFamilyKey(testCase.family, '')
  // Étape 2 : le type retenu est comparé au type attendu.
  const actual = detectObjectType(testCase.name, familyKey)
  if (actual !== testCase.expected) {
    failureCount += 1
    const expectedText = testCase.expected ?? 'motif de famille'
    const actualText = actual ?? 'motif de famille'
    console.error(`ÉCHEC  ${testCase.family} « ${testCase.name} » : attendu ${expectedText}, obtenu ${actualText} (${testCase.source})`)
  }
}

const passedCount = cases.length - failureCount
console.info(`[test:types] ${passedCount} cas réussis sur ${cases.length}`)
if (failureCount > 0) {
  process.exitCode = 1
}
