// Choix du dessin d'un article d'après son nom (aucune photo n'est encore disponible).
//
// Règle, dans cet ordre (critique 2, M8) :
// 1. On ne garde que la partie du nom placée avant « pour » : dans « Support mural pour
//    téléviseur » ou « Tétine pour biberon », l'objet vendu est avant « pour ».
// 2. Si cette partie contient un mot d'accessoire (housse, support, casque, pompe, câble…,
//    liste ACCESSORY_WORDS) ou un nom d'objet voisin mais différent (« table de chevet »,
//    « lit parapluie », liste OTHER_OBJECT_PHRASES), l'article n'a pas de dessin précis :
//    « Housse de chaise » ne doit jamais montrer une chaise, ni « Casque vélo » un vélo.
// 3. Sinon, on cherche les mots-clés de OBJECT_KEYWORDS n'importe où dans le nom, et le
//    mot-clé placé le plus tôt l'emporte : « Chaîne de vélo » → chaîne, « Smart TV » → téléviseur.
// 4. Rien de reconnu : pas de dessin précis. Le site montre alors un visuel neutre (la couleur
//    de la famille, un motif abstrait et son nom), jamais un objet qui pourrait être faux.
//
// Pour ajouter un type : dessiner l'objet dans components/illustrations/objects.tsx,
// l'ajouter à OBJECT_DRAWINGS (components/illustrations/ObjectIllustration.tsx),
// puis ajouter une ligne ici. Les mots s'écrivent en minuscules ; accents et
// pluriels (s, x) sont ignorés à la comparaison.

import { normalizeText } from '../lib/search'

export type ObjectType =
  | 'velo'
  | 'chaine'
  | 'pneu'
  | 'refrigerateur'
  | 'congelateur'
  | 'cuisiniere'
  | 'machine-a-laver'
  | 'climatiseur'
  | 'ventilateur'
  | 'fer-a-repasser'
  | 'televiseur'
  | 'enceinte'
  | 'marmite'
  | 'assiettes'
  | 'verres'
  | 'chaise'
  | 'table'
  | 'lit'
  | 'matelas'
  | 'plante'
  | 'poussette'
  | 'biberon'

type KeywordRule = {
  object: ObjectType
  /** Mots ou groupes de mots qui désignent l'objet, n'importe où dans le nom. */
  keywords: string[]
}

export const OBJECT_KEYWORDS: KeywordRule[] = [
  { object: 'velo', keywords: ['vélo', 'bicyclette', 'vtt'] },
  { object: 'chaine', keywords: ['chaîne'] },
  { object: 'pneu', keywords: ['pneu', 'roue', 'chambre à air'] },
  { object: 'refrigerateur', keywords: ['réfrigérateur', 'frigo', 'frigidaire'] },
  { object: 'congelateur', keywords: ['congélateur'] },
  { object: 'cuisiniere', keywords: ['cuisinière', 'gazinière'] },
  { object: 'machine-a-laver', keywords: ['machine à laver', 'lave-linge', 'lave linge'] },
  { object: 'climatiseur', keywords: ['climatiseur', 'clim', 'climatisation'] },
  { object: 'ventilateur', keywords: ['ventilateur', 'ventilo'] },
  { object: 'fer-a-repasser', keywords: ['fer à repasser', 'fer vapeur', 'fer à vapeur'] },
  { object: 'televiseur', keywords: ['téléviseur', 'télévision', 'télé', 'tv'] },
  { object: 'enceinte', keywords: ['enceinte', 'haut-parleur', 'baffle'] },
  { object: 'marmite', keywords: ['marmite', 'casserole', 'cocotte', 'faitout'] },
  { object: 'assiettes', keywords: ['assiette'] },
  { object: 'verres', keywords: ['verre', 'gobelet'] },
  { object: 'chaise', keywords: ['chaise'] },
  { object: 'table', keywords: ['table'] },
  { object: 'lit', keywords: ['lit'] },
  { object: 'matelas', keywords: ['matelas'] },
  { object: 'plante', keywords: ['plante'] },
  { object: 'poussette', keywords: ['poussette'] },
  { object: 'biberon', keywords: ['biberon'] },
]

/**
 * Mots d'accessoire ou de pièce : leur présence l'emporte sur tout mot-clé
 * (« Housse de chaise », « Pompe à vélo », « Meuble TV », « Lubrifiant chaîne »).
 */
const ACCESSORY_WORDS = new Set([
  'accessoire',
  'adaptateur',
  'antenne',
  'antivol',
  'bavoir',
  'cable',
  'cadenas',
  'casque',
  'chargeur',
  'chauffe',
  'couvercle',
  'coussin',
  'drap',
  'egouttoir',
  'etagere',
  'filtre',
  'frein',
  'garde',
  'goupillon',
  'graisse',
  'guidon',
  'habillage',
  'housse',
  'huile',
  'klaxon',
  'lampe',
  'lubrifiant',
  'meuble',
  'moustiquaire',
  'multiprise',
  'nappe',
  'nettoyant',
  'ombrelle',
  'panier',
  'pedale',
  'phare',
  'piece',
  'pompe',
  'protection',
  'protege',
  'rallonge',
  'reparation',
  'rustine',
  'sac',
  'sacoche',
  'selle',
  'sonnette',
  'sterilisateur',
  'support',
  'telecommande',
  'tetine',
])

/** Objets dont le nom contient un mot-clé mais qui ne ressemblent pas à son dessin. */
const OTHER_OBJECT_PHRASES = ['table de chevet', 'table à repasser', 'lit parapluie']

/** Mot qui sépare l'objet vendu de l'objet auquel il est destiné. */
const PURPOSE_WORD = 'pour'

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

/** Étape 1 : mots placés avant « pour » (tout le nom s'il n'y a pas de « pour »). */
function wordsBeforePurpose(name: string): string[] {
  const words = wordsOf(name)
  const purposeIndex = words.indexOf(PURPOSE_WORD)
  if (purposeIndex === -1) {
    return words
  }
  return words.slice(0, purposeIndex)
}

/** Position du groupe de mots dans le nom, ou -1 s'il n'y figure pas. */
function findPhrase(nameWords: string[], phrase: string): number {
  const phraseWords = wordsOf(phrase)
  if (phraseWords.length === 0) {
    return -1
  }
  const lastStart = nameWords.length - phraseWords.length
  for (let start = 0; start <= lastStart; start += 1) {
    let allEqual = true
    for (let offset = 0; offset < phraseWords.length; offset += 1) {
      if (nameWords[start + offset] !== phraseWords[offset]) {
        allEqual = false
        break
      }
    }
    if (allEqual) {
      return start
    }
  }
  return -1
}

/** Étape 2 : vrai si le nom désigne un accessoire ou un objet voisin mais différent. */
function isAccessoryOrOtherObject(nameWords: string[]): boolean {
  for (const word of nameWords) {
    if (ACCESSORY_WORDS.has(word)) {
      return true
    }
  }
  for (const phrase of OTHER_OBJECT_PHRASES) {
    if (findPhrase(nameWords, phrase) !== -1) {
      return true
    }
  }
  return false
}

/** Étape 3 : type dont un mot-clé apparaît le plus tôt dans le nom, ou null. */
function earliestKeyword(nameWords: string[]): ObjectType | null {
  let bestType: ObjectType | null = null
  let bestPosition = nameWords.length
  for (const rule of OBJECT_KEYWORDS) {
    for (const keyword of rule.keywords) {
      const position = findPhrase(nameWords, keyword)
      if (position !== -1 && position < bestPosition) {
        bestType = rule.object
        bestPosition = position
      }
    }
  }
  return bestType
}

/** Type d'objet reconnu dans le nom d'un article, ou null s'il n'a pas de dessin précis. */
export function detectObjectType(productName: string): ObjectType | null {
  const nameWords = wordsBeforePurpose(productName)
  if (isAccessoryOrOtherObject(nameWords)) {
    return null
  }
  return earliestKeyword(nameWords)
}
