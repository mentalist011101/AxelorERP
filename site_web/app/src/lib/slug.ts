// Segment d'URL d'une fiche article, dérivé du code Axelor.
// On garde lettres, chiffres, tiret et souligné ; tout le reste devient un tiret,
// pour que le nom du fichier HTML généré au build soit sûr partout.

export function productSlug(code: string): string {
  const safe = code.trim().replace(/[^A-Za-z0-9_-]+/g, '-')
  return safe.replace(/^-+|-+$/g, '')
}
