// Exécute un fichier TypeScript du site avec le chargeur de modules de Vite (déjà installé),
// sans dépendance supplémentaire. Usage : node scripts/run-ts.mjs tests/object-types.test.ts
import path from 'node:path'
import { runnerImport } from 'vite'

const file = process.argv[2]
if (file === undefined) {
  console.error('Indiquez le fichier à exécuter.')
  process.exit(1)
}
await runnerImport(path.resolve(file), { configFile: false, logLevel: 'error' })
