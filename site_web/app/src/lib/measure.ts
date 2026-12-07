// Mesure lisible dans le nom d'un article (« Réfrigérateur 200 L » → « 200 L »).
// Elle s'affiche en étiquette sur l'illustration pour distinguer deux articles de la même famille.

const MEASURE_PATTERN =
  /(\d+(?:[.,]\d+)?)\s?(L|litres?|pouces|"|feux|places|cm|kg|W|ml|cl)(?![\p{L}\d])/iu

export function extractMeasure(name: string): string | null {
  const match = MEASURE_PATTERN.exec(name)
  if (match === null) {
    return null
  }
  const amount = match[1] ?? ''
  const unit = match[2] ?? ''
  return `${amount} ${unit}`
}
