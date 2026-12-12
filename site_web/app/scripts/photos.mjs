// Préparation des photos du site : « npm run photos » (docs/photos-produits.md).
//
// Lit les photos brutes déposées dans site_web/photos_source/ et écrit, dans public/,
// des WebP recadrés, en plusieurs tailles, chacun sous son plafond de poids :
//   <code>.jpg          → produits/<code>.webp (carré, 1200 px) + -800w + -400w   (< 80 Ko)
//   famille-<CODE>.jpg  → familles/<CODE>.webp (5:3, 800 px) + -400w             (< 80 Ko)
//   accueil.jpg         → accueil/accueil.webp (4:3, 1200 px) + -800w + -480w     (< 150 Ko)
//   tiktok-<n>.jpg      → tiktok/<n>.webp (9:16, 640 px) + -480w + -320w          (< 60 Ko)
//   accueil.mp4         → accueil/accueil.mp4, copiée telle quelle si < 1,5 Mo (jamais transcodée)
// Entrées acceptées : .jpg, .jpeg, .png, .webp (et .mp4 pour la boucle d'accueil).
// Le script ne supprime rien dans photos_source/ et n'agrandit jamais une photo trop petite.
// sharp est une dépendance de développement : il ne sert qu'ici, jamais dans le site livré.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const APP_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SITE_DIR = path.resolve(APP_DIR, '..')
const SOURCE_DIR = path.join(SITE_DIR, 'photos_source')
const PUBLIC_DIR = path.join(APP_DIR, 'public')
const DATA_DIR = path.join(SITE_DIR, 'data')

const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp']
/** Qualités WebP essayées dans l'ordre, jusqu'à passer sous le plafond de poids. */
const QUALITY_STEPS = [82, 76, 70, 64, 58, 52, 46, 40]
/** 1 Ko = 1 000 octets (plafonds stricts). */
const BYTES_PER_KO = 1000
const MAX_VIDEO_BYTES = 1_500_000

/**
 * Sortie par sorte de photo : dossier dans public/, proportion largeur:hauteur, largeurs
 * (la première est le fichier principal, les autres reçoivent le suffixe « -<largeur>w »)
 * et plafond de poids par fichier.
 */
const KINDS = {
  product: { label: 'article', folder: 'produits', ratio: [1, 1], widths: [1200, 800, 400], maxBytes: 80_000 },
  family: { label: 'famille', folder: 'familles', ratio: [5, 3], widths: [800, 400], maxBytes: 80_000 },
  hero: { label: 'accueil', folder: 'accueil', ratio: [4, 3], widths: [1200, 800, 480], maxBytes: 150_000 },
  // TikTok : le palier 480 sert les téléphones de densité 2 (vignette de 222 px à 390 px ;
  // critique 7, M12) ; sans lui, ils prenaient la 640. Plafond de 60 Ko : la 640 ne sert
  // qu'aux écrans de densité 3, une qualité un peu plus basse ne s'y voit pas.
  tiktok: { label: 'TikTok', folder: 'tiktok', ratio: [9, 16], widths: [640, 480, 320], maxBytes: 60_000 },
}

function toKo(bytes) {
  return Math.round(bytes / BYTES_PER_KO)
}

/** Sorte et nom de sortie d'un fichier source, ou null s'il n'est pas reconnu. */
function classify(fileName) {
  const extension = path.extname(fileName).toLowerCase()
  const stem = path.basename(fileName, path.extname(fileName))
  const lowerStem = stem.toLowerCase()
  if (extension === '.mp4') {
    return lowerStem === 'accueil' ? { kind: 'video', name: 'accueil' } : null
  }
  if (!IMAGE_EXTENSIONS.includes(extension)) {
    return null
  }
  if (lowerStem === 'accueil') {
    return { kind: 'hero', name: 'accueil' }
  }
  if (lowerStem.startsWith('famille-')) {
    return { kind: 'family', name: stem.slice('famille-'.length) }
  }
  if (lowerStem.startsWith('tiktok-')) {
    return { kind: 'tiktok', name: stem.slice('tiktok-'.length) }
  }
  return { kind: 'product', name: stem }
}

/** Codes d'articles et de familles du catalogue utilisé par le site (pour repérer une faute de frappe). */
function readCatalogueCodes() {
  const realFile = path.join(DATA_DIR, 'catalogue.json')
  const sampleFile = path.join(DATA_DIR, 'catalogue.sample.json')
  const file = fs.existsSync(realFile) ? realFile : sampleFile
  const catalogue = JSON.parse(fs.readFileSync(file, 'utf-8'))
  const productCodes = new Set()
  const familyCodes = new Set()
  for (const product of catalogue.products ?? []) {
    productCodes.add(String(product.code))
  }
  for (const category of catalogue.categories ?? []) {
    familyCodes.add(String(category.code))
  }
  return { file: path.basename(file), productCodes, familyCodes }
}

/** Largeur et hauteur de la photo telle qu'elle s'affiche (orientation de l'appareil appliquée). */
async function displayedSize(sourceFile) {
  const metadata = await sharp(sourceFile).metadata()
  const width = metadata.width ?? 0
  const height = metadata.height ?? 0
  // Orientations EXIF 5 à 8 : la photo est tournée d'un quart de tour.
  const isTurned = (metadata.orientation ?? 1) >= 5
  if (isTurned) {
    return { width: height, height: width }
  }
  return { width, height }
}

/** Plus grande largeur possible après recadrage à la proportion voulue (sans agrandir). */
function largestCropWidth(size, ratio) {
  const [ratioWidth, ratioHeight] = ratio
  const widthFromHeight = Math.floor((size.height * ratioWidth) / ratioHeight)
  return Math.min(size.width, widthFromHeight)
}

/** Recadre au centre, redimensionne et encode en WebP, en baissant la qualité par paliers. */
async function encodeUnderLimit(sourceFile, width, height, maxBytes) {
  let lastSize = 0
  for (const quality of QUALITY_STEPS) {
    const buffer = await sharp(sourceFile)
      .autoOrient()
      .resize({ width, height, fit: 'cover', position: 'centre' })
      .webp({ quality, effort: 6 })
      .toBuffer()
    lastSize = buffer.length
    if (buffer.length < maxBytes) {
      return { buffer, quality, size: buffer.length }
    }
  }
  return { buffer: null, quality: QUALITY_STEPS[QUALITY_STEPS.length - 1], size: lastSize }
}

/** Largeurs à produire : la principale (réduite si la photo est petite), puis les plus petites. */
function plannedWidths(kind, cropWidth) {
  const [mainTarget, ...smallerTargets] = kind.widths
  const mainWidth = Math.min(mainTarget, cropWidth)
  const widths = [{ width: mainWidth, isMain: true }]
  for (const width of smallerTargets) {
    if (width < mainWidth) {
      widths.push({ width, isMain: false })
    }
  }
  return widths
}

/** Produit toutes les tailles d'une photo ; renvoie le nombre d'échecs. */
async function processImage(sourceName, kind, name, log) {
  const sourceFile = path.join(SOURCE_DIR, sourceName)
  const size = await displayedSize(sourceFile)
  const cropWidth = largestCropWidth(size, kind.ratio)
  const [ratioWidth, ratioHeight] = kind.ratio
  if (cropWidth < kind.widths[0]) {
    log.push(`  note : ${sourceName} fait ${size.width}×${size.height} px, trop petite pour ${kind.widths[0]} px de large (jamais agrandie).`)
  }
  fs.mkdirSync(path.join(PUBLIC_DIR, kind.folder), { recursive: true })
  let failures = 0
  for (const planned of plannedWidths(kind, cropWidth)) {
    const height = Math.round((planned.width * ratioHeight) / ratioWidth)
    const suffix = planned.isMain ? '' : `-${planned.width}w`
    const outputPath = `${kind.folder}/${name}${suffix}.webp`
    const result = await encodeUnderLimit(sourceFile, planned.width, height, kind.maxBytes)
    if (result.buffer === null) {
      failures += 1
      log.push(`  ÉCHEC ${sourceName} → ${outputPath} : ${toKo(result.size)} Ko en qualité ${result.quality}, plafond ${toKo(kind.maxBytes)} Ko. Fichier non écrit.`)
      continue
    }
    fs.writeFileSync(path.join(PUBLIC_DIR, outputPath), result.buffer)
    log.push(`  OK    ${sourceName} → ${outputPath} (${planned.width}×${height}, ${toKo(result.size)} Ko, qualité ${result.quality})`)
  }
  return failures
}

/** Copie la boucle d'accueil si elle pèse moins de 1,5 Mo ; refusée sinon (aucun transcodage). */
function processVideo(sourceName, log) {
  const sourceFile = path.join(SOURCE_DIR, sourceName)
  const sizeInBytes = fs.statSync(sourceFile).size
  if (sizeInBytes >= MAX_VIDEO_BYTES) {
    log.push(`  ÉCHEC ${sourceName} : ${toKo(sizeInBytes)} Ko, plafond ${toKo(MAX_VIDEO_BYTES)} Ko. Vidéo refusée (à raccourcir ou recompresser avant dépôt).`)
    return 1
  }
  fs.mkdirSync(path.join(PUBLIC_DIR, 'accueil'), { recursive: true })
  fs.copyFileSync(sourceFile, path.join(PUBLIC_DIR, 'accueil', 'accueil.mp4'))
  log.push(`  OK    ${sourceName} → accueil/accueil.mp4 (${toKo(sizeInBytes)} Ko, copiée telle quelle)`)
  return 0
}

/** Signale un code d'article ou de famille absent du catalogue (photo produite quand même). */
function warnUnknownCode(entry, codes, log) {
  if (entry.kind === 'product' && !codes.productCodes.has(entry.name)) {
    log.push(`  attention : aucun article « ${entry.name} » dans ${codes.file} (faute de frappe dans le nom du fichier ?).`)
  }
  if (entry.kind === 'family' && !codes.familyCodes.has(entry.name)) {
    log.push(`  attention : aucune famille « ${entry.name} » dans ${codes.file}.`)
  }
}

/** Fichiers sources reconnus, un seul par sortie (le premier par ordre alphabétique). */
function listSources(log) {
  const entries = []
  const seenTargets = new Set()
  for (const fileName of fs.readdirSync(SOURCE_DIR).sort()) {
    const entry = classify(fileName)
    if (entry === null) {
      log.push(`  ignoré : ${fileName} (format non reconnu)`)
      continue
    }
    const target = `${entry.kind}/${entry.name}`
    if (seenTargets.has(target)) {
      log.push(`  ignoré : ${fileName} (une autre photo donne déjà ${target})`)
      continue
    }
    seenTargets.add(target)
    entries.push({ ...entry, fileName })
  }
  return entries
}

async function main() {
  if (!fs.existsSync(SOURCE_DIR)) {
    console.info(`[photos] Dossier absent : ${SOURCE_DIR}. Créez-le et déposez-y les photos (voir docs/photos-produits.md).`)
    return
  }
  const log = []
  const codes = readCatalogueCodes()
  const entries = listSources(log)
  let failureCount = 0
  for (const entry of entries) {
    warnUnknownCode(entry, codes, log)
    if (entry.kind === 'video') {
      failureCount += processVideo(entry.fileName, log)
      continue
    }
    failureCount += await processImage(entry.fileName, KINDS[entry.kind], entry.name, log)
  }
  console.info(`[photos] ${entries.length} fichiers lus dans photos_source/ :`)
  console.info(log.join('\n'))
  if (failureCount > 0) {
    console.error(`[photos] ${failureCount} échec(s) : voir les lignes ÉCHEC ci-dessus.`)
    process.exitCode = 1
    return
  }
  console.info('[photos] Terminé sans échec. Relancez « npm run build » pour que le site les utilise.')
}

await main()
