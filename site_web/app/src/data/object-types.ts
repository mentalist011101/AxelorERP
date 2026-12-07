// Choix du dessin d'un article d'après son nom (aucune photo n'est encore disponible).
//
// Principe : on lit le « mot principal » du nom, c'est-à-dire le premier mot utile
// (« Lot de 6 assiettes » → « assiettes », « Chaîne de vélo » → « chaîne »), et on le cherche
// dans la table OBJECT_KEYWORDS ci-dessous. Si rien ne correspond, l'article reçoit
// l'illustration générique de sa famille, puis, à défaut, un colis neutre : on préfère un
// visuel moins précis à un objet faux (un vélo pour une chaîne, un téléviseur pour une enceinte).
//
// Pour ajouter un type : dessiner l'objet dans components/illustrations/objects.tsx,
// l'ajouter à OBJECT_DRAWINGS (components/illustrations/ObjectIllustration.tsx),
// puis ajouter une ligne ici. Les mots-clés s'écrivent en minuscules ; accents et
// pluriels (s, x) sont ignorés à la comparaison.

import { normalizeText } from '../lib/search'

export type ObjectType =
  | 'velo'
  | 'chaine'
  | 'pneu'
  | 'refrigerateur'
  | 'cuisiniere'
  | 'machine-a-laver'
  | 'ventilateur'
  | 'televiseur'
  | 'enceinte'
  | 'marmite'
  | 'assiettes'
  | 'chaise'
  | 'table'
  | 'plante'
  | 'poussette'
  | 'biberon'

type KeywordRule = {
  object: ObjectType
  /** Mots (ou groupes de mots) qui doivent ouvrir le nom de l'article. */
  keywords: string[]
}

export const OBJECT_KEYWORDS: KeywordRule[] = [
  { object: 'velo', keywords: ['vélo', 'bicyclette', 'vtt'] },
  { object: 'chaine', keywords: ['chaîne'] },
  { object: 'pneu', keywords: ['pneu', 'roue', 'chambre à air'] },
  { object: 'refrigerateur', keywords: ['réfrigérateur', 'frigo', 'frigidaire'] },
  { object: 'cuisiniere', keywords: ['cuisinière', 'gazinière'] },
  { object: 'machine-a-laver', keywords: ['machine à laver', 'lave-linge', 'lave linge'] },
  { object: 'ventilateur', keywords: ['ventilateur', 'ventilo'] },
  { object: 'televiseur', keywords: ['téléviseur', 'télévision', 'télé', 'tv'] },
  { object: 'enceinte', keywords: ['enceinte', 'haut-parleur', 'baffle'] },
  { object: 'marmite', keywords: ['marmite', 'casserole', 'cocotte', 'faitout'] },
  { object: 'assiettes', keywords: ['assiette'] },
  { object: 'chaise', keywords: ['chaise'] },
  { object: 'table', keywords: ['table'] },
  { object: 'plante', keywords: ['plante'] },
  { object: 'poussette', keywords: ['poussette'] },
  { object: 'biberon', keywords: ['biberon'] },
]

/**
 * Mots sautés au début du nom pour trouver le mot principal :
 * quantités (« Lot de 6 »), conditionnements et adjectifs courants.
 */
const SKIPPED_WORDS = new Set([
  'lot',
  'set',
  'kit',
  'paire',
  'pack',
  'ensemble',
  'de',
  'd',
  'du',
  'des',
  'un',
  'une',
  'petit',
  'petite',
  'grand',
  'grande',
  'mini',
  'nouveau',
  'nouvelle',
])

/** Singulier approximatif : « assiettes » → « assiette », « pneux » → « pneu ». */
function singular(word: string): string {
  const isLongEnough = word.length > 3
  const endsWithPlural = word.endsWith('s') || word.endsWith('x')
  if (isLongEnough && endsWithPlural) {
    return word.slice(0, -1)
  }
  return word
}

/** Mots du texte, sans accents, en minuscules et au singulier ; tirets et apostrophes séparent. */
function wordsOf(text: string): string[] {
  const normalized = normalizeText(text)
  const pieces = normalized.split(/[^a-z0-9]+/)
  const words: string[] = []
  for (const piece of pieces) {
    if (piece !== '') {
      words.push(singular(piece))
    }
  }
  return words
}

/** Mots du nom à partir du mot principal (articles, quantités et adjectifs sautés). */
function mainWords(name: string): string[] {
  const words = wordsOf(name)
  let start = 0
  while (start < words.length) {
    const word = words[start] ?? ''
    const isNumber = /^\d+$/.test(word)
    if (!isNumber && !SKIPPED_WORDS.has(word)) {
      break
    }
    start += 1
  }
  return words.slice(start)
}

/** Vrai si les mots du nom commencent par ceux du mot-clé. */
function startsWithKeyword(nameWords: string[], keyword: string): boolean {
  const keywordWords = wordsOf(keyword)
  if (keywordWords.length === 0) {
    return false
  }
  for (let index = 0; index < keywordWords.length; index += 1) {
    if (nameWords[index] !== keywordWords[index]) {
      return false
    }
  }
  return true
}

/** Type d'objet reconnu dans le nom d'un article, ou null si aucun ne correspond. */
export function detectObjectType(productName: string): ObjectType | null {
  const nameWords = mainWords(productName)
  for (const rule of OBJECT_KEYWORDS) {
    for (const keyword of rule.keywords) {
      if (startsWithKeyword(nameWords, keyword)) {
        return rule.object
      }
    }
  }
  return null
}
