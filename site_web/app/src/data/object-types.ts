// Choix du dessin d'un article d'après son nom et sa famille (aucune photo n'est encore disponible).
//
// Principe (critique 3, M9) : en français, l'objet vendu est le PREMIER nom de l'article, la
// suite le précise. « Siège vélo enfant » est un siège, « Décodeur TV » un décodeur, « Joint de
// réfrigérateur » un joint. On ne dessine donc un objet que si son nom ouvre celui de l'article.
//
// Règle, dans cet ordre :
// 1. On ne garde que la partie du nom placée avant « pour » (« Tétine pour biberon »).
// 2. Si cette partie contient un mot d'accessoire (housse, support, casque…, ACCESSORY_WORDS)
//    ou le nom d'un objet voisin mais différent (« chaise haute », « lit bébé »,
//    OTHER_OBJECT_PHRASES), l'article n'a pas de dessin précis.
// 3. On saute les mots d'introduction (« lot de 6 », « grand », « smart », les nombres,
//    LEADING_WORDS). Le mot-clé doit commencer au premier mot qui reste : « Smart TV » →
//    téléviseur, « Lot de 6 assiettes » → assiettes, mais « Siège vélo » → rien.
// 4. Le type trouvé n'est accepté que dans sa famille (OBJECT_FAMILIES) : une « Chaîne hi-fi »
//    rangée en Électronique ne reçoit jamais la chaîne de vélo.
// 5. Rien de reconnu : pas de dessin précis. Le site montre alors le motif de la famille,
//    jamais un objet qui pourrait être faux.
//
// Pour ajouter un type : dessiner l'objet dans components/illustrations/objects.tsx,
// l'ajouter à OBJECT_DRAWINGS (components/illustrations/ObjectIllustration.tsx), puis ajouter
// une ligne dans OBJECT_KEYWORDS et OBJECT_FAMILIES, et un cas dans tests/object-types.cases.json.
// Les mots s'écrivent en minuscules ; accents et pluriels (s, x) sont ignorés à la comparaison.

import { normalizeText } from '../lib/search'
import type { FamilyKey } from './family-key'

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
  /** Mots ou groupes de mots qui désignent l'objet, au début du nom. */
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
 * Familles où chaque type est accepté (critique 3, M9, point 2). Le fer à repasser et le
 * ventilateur peuvent être rangés en électroménager ou en électronique selon la boutique ;
 * un vélo d'enfant peut l'être en « Bébé et enfants ».
 */
export const OBJECT_FAMILIES: Record<ObjectType, FamilyKey[]> = {
  velo: ['VEL', 'BEB'],
  chaine: ['VEL'],
  pneu: ['VEL'],
  refrigerateur: ['GEM'],
  congelateur: ['GEM'],
  cuisiniere: ['GEM'],
  'machine-a-laver': ['GEM'],
  climatiseur: ['GEM'],
  ventilateur: ['GEM', 'ELE'],
  'fer-a-repasser': ['GEM', 'ELE'],
  televiseur: ['ELE'],
  enceinte: ['ELE'],
  marmite: ['VAI'],
  assiettes: ['VAI'],
  verres: ['VAI'],
  chaise: ['MEU'],
  table: ['MEU'],
  lit: ['MEU'],
  matelas: ['MEU'],
  plante: ['MEU'],
  poussette: ['BEB'],
  biberon: ['BEB'],
}

/**
 * Mots d'introduction sautés avant de lire l'objet (critique 3, M9, point 1) :
 * « Lot de 6 assiettes », « Grand réfrigérateur », « Smart TV », « Nouvelle cuisinière ».
 * Écrits sans accents et au singulier. Les nombres sont sautés aussi (voir isLeadingWord).
 */
const LEADING_WORDS = new Set([
  'lot',
  'set',
  'paire',
  'de',
  'd',
  'du',
  'des',
  'le',
  'la',
  'l',
  'un',
  'une',
  'grand',
  'grande',
  'petit',
  'petite',
  'gros',
  'grosse',
  'mini',
  'smart',
  'nouveau',
  'nouvelle',
  'beau',
  'belle',
  'joli',
  'jolie',
])

/**
 * Mots d'accessoire ou de pièce : leur présence l'emporte sur tout mot-clé
 * (« Vélo avec antivol », « Lot de 2 housses de chaise »).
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

/**
 * Objets dont le nom commence par un mot-clé, mais qui ne ressemblent pas à son dessin
 * (critique 2, M8, et critique 3, M9, point 3).
 */
const OTHER_OBJECT_PHRASES = [
  'table de chevet',
  'table de nuit',
  'table à repasser',
  'table à langer',
  'chaise haute',
  'lit parapluie',
  'lit bébé',
  'lit enfant',
  'verre trempé',
  'vélo d’appartement',
  'vélo elliptique',
  'vélo d’équilibre',
  'ventilateur de plafond',
  'chaîne hi-fi',
  'chaîne hifi',
  // Critique 4, m49 : un boîtier, pas un téléviseur ; un congélateur armoire, pas un coffre ;
  // un verre gradué de cuisine, pas un verre à boire.
  'tv box',
  'congélateur vertical',
  'congélateur armoire',
  'verre doseur',
  // Critique 5, m55 : « droit » dit la même chose que « vertical » (une armoire, pas un
  // coffre) ; un verre mesureur ou gradué sert en cuisine, ce n'est pas un verre à boire.
  'congélateur droit',
  'verre mesureur',
  'verre gradué',
  'verre à mesurer',
]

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

/** Vrai si le groupe de mots commence exactement à la position donnée du nom. */
function phraseStartsAt(nameWords: string[], phrase: string, start: number): boolean {
  const phraseWords = wordsOf(phrase)
  if (phraseWords.length === 0) {
    return false
  }
  if (start + phraseWords.length > nameWords.length) {
    return false
  }
  for (let offset = 0; offset < phraseWords.length; offset += 1) {
    if (nameWords[start + offset] !== phraseWords[offset]) {
      return false
    }
  }
  return true
}

/** Vrai si le groupe de mots figure n'importe où dans le nom. */
function containsPhrase(nameWords: string[], phrase: string): boolean {
  for (let start = 0; start < nameWords.length; start += 1) {
    if (phraseStartsAt(nameWords, phrase, start)) {
      return true
    }
  }
  return false
}

/** Étape 2 : vrai si le nom désigne un accessoire ou un objet voisin mais différent. */
function isAccessoryOrOtherObject(nameWords: string[]): boolean {
  for (const word of nameWords) {
    if (ACCESSORY_WORDS.has(word)) {
      return true
    }
  }
  for (const phrase of OTHER_OBJECT_PHRASES) {
    if (containsPhrase(nameWords, phrase)) {
      return true
    }
  }
  return false
}

/** Vrai pour un mot d'introduction ou un nombre (« lot », « de », « 6 », « 2x »). */
function isLeadingWord(word: string): boolean {
  if (LEADING_WORDS.has(word)) {
    return true
  }
  const isNumber = /^\d+[a-z]?$/.test(word)
  return isNumber
}

/** Étape 3 : position du premier mot significatif (après « lot de 6 », « grand »…). */
function firstSignificantPosition(nameWords: string[]): number {
  let position = 0
  while (position < nameWords.length && isLeadingWord(nameWords[position] ?? '')) {
    position += 1
  }
  return position
}

/** Étape 3 : type dont un mot-clé ouvre le nom (après les mots d'introduction), ou null. */
function leadingObjectType(nameWords: string[]): ObjectType | null {
  const start = firstSignificantPosition(nameWords)
  for (const rule of OBJECT_KEYWORDS) {
    for (const keyword of rule.keywords) {
      if (phraseStartsAt(nameWords, keyword, start)) {
        return rule.object
      }
    }
  }
  return null
}

/**
 * Type d'objet d'un article, ou null s'il n'a pas de dessin précis.
 * `familyKey` est la famille reconnue de l'article (data/family-key.ts), null si inconnue.
 */
export function detectObjectType(productName: string, familyKey: FamilyKey | null): ObjectType | null {
  const nameWords = wordsBeforePurpose(productName)
  if (isAccessoryOrOtherObject(nameWords)) {
    return null
  }
  const objectType = leadingObjectType(nameWords)
  if (objectType === null || familyKey === null) {
    return null
  }
  // Étape 4 : le type n'est accepté que dans sa famille.
  const allowedFamilies = OBJECT_FAMILIES[objectType]
  if (!allowedFamilies.includes(familyKey)) {
    return null
  }
  return objectType
}
