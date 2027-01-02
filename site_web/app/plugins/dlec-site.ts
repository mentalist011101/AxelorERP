// Plugin Vite du site DLEC.
// 1. Module virtuel « virtual:dlec-data » : catalogue, boutique, photos et vidéos, lus et
//    nettoyés au build (aucun appel réseau, aucune donnée hors liste blanche).
// 2. Balises <head> de l'accueil (placeholder <!-- dlec:head --> dans index.html), avec le
//    préchargement de la photo d'en-tête quand elle existe.
// 3. Après le build : une copie de index.html par page (catalogue.html,
//    article/<code>.html) avec son titre, sa description et le préchargement de sa photo
//    principale quand elle existe, plus 404.html.
//    GitHub Pages sert ainsi chaque URL directement (code 200), sans réécriture.
// 4. Après le build : retrait de dist/ des photos que le site ne référence pas
//    (plugins/media-publish.ts).

import fs from 'node:fs'
import path from 'node:path'
import type { Plugin } from 'vite'
import { resolveFamilyKey } from '../src/data/family-key'
import { detectObjectType } from '../src/data/object-types'
import type { Catalogue, Media, ResponsiveImage, Shop } from '../src/data/types'
import { buildSrcSet, IMAGE_SIZES, publicUrl, type ImageSizesKey } from '../src/lib/responsive-image'
import {
  cleanCatalogue,
  cleanShop,
  pickCatalogueFile,
  rawTikTokVideos,
  readJson,
} from './clean-data'
import { loadMedia } from './media'
import { keepCatalogueMedia, pruneUnusedMedia } from './media-publish'
import {
  catalogueMeta,
  homeMeta,
  productMeta,
  renderMetaTags,
  type PageMeta,
} from './page-meta'

const VIRTUAL_ID = 'virtual:dlec-data'
const RESOLVED_VIRTUAL_ID = '\0' + VIRTUAL_ID
const HEAD_PLACEHOLDER = '<!-- dlec:head -->'

type Options = {
  /** Dossier site_web/ (contient data/ et config/). */
  siteDir: string
  /** Dossier public/ de l'application (photos dans produits/, familles/, accueil/, tiktok/). */
  publicDir: string
  /** Adresse absolue du site, terminée par « / », ou '' si inconnue. */
  siteUrl: string
}

type SiteData = {
  catalogue: Catalogue
  shop: Shop
  media: Media
  catalogueFile: string
}

/**
 * Fichier de la boutique : config/boutique.json, ou le fichier indiqué par la variable
 * DLEC_BOUTIQUE (tests locaux avec un numéro ou des vidéos factices, jamais commités).
 */
function shopFilePath(options: Options): string {
  const testFile = process.env.DLEC_BOUTIQUE ?? ''
  if (testFile !== '') {
    return path.resolve(testFile)
  }
  return path.join(options.siteDir, 'config', 'boutique.json')
}

function loadSiteData(options: Options): SiteData {
  const catalogueFile = pickCatalogueFile(path.join(options.siteDir, 'data'))
  const shopFile = shopFilePath(options)
  const rawShop = readJson(shopFile)
  const catalogue = cleanCatalogue(readJson(catalogueFile))
  const allMedia = loadMedia(options.publicDir, rawTikTokVideos(rawShop))
  return {
    catalogue,
    shop: cleanShop(rawShop),
    // Seules les photos d'articles et de familles du catalogue sont gardées (critique 7, m71).
    media: keepCatalogueMedia(allMedia, catalogue),
    catalogueFile,
  }
}

function renderVirtualModule(data: SiteData): string {
  const lines = [
    `export const catalogue = ${JSON.stringify(data.catalogue)}`,
    `export const shop = ${JSON.stringify(data.shop)}`,
    `export const media = ${JSON.stringify(data.media)}`,
  ]
  return lines.join('\n')
}

/**
 * Balise de préchargement d'une photo, avec exactement le même srcset et le même sizes que
 * son <img> : sinon le navigateur la téléchargerait deux fois.
 */
function renderImagePreload(image: ResponsiveImage, sizes: ImageSizesKey, base: string): string {
  const href = publicUrl(base, image.path)
  const srcSet = buildSrcSet(base, image)
  return `<link rel="preload" as="image" type="image/webp" href="${href}" imagesrcset="${srcSet}" imagesizes="${IMAGE_SIZES[sizes]}" fetchpriority="high" />`
}

/**
 * Préchargement de la photo d'en-tête (RETOURS.md, règles d'image) : seulement si elle
 * existe, et seulement sur l'accueil.
 */
function renderHeroPreload(media: Media, base: string): string {
  if (media.hero === null) {
    return ''
  }
  return renderImagePreload(media.hero, 'hero', base)
}

/**
 * Préchargement de la photo de la première carte du catalogue (ordre du catalogue, sans
 * filtre), si elle existe : c'est l'élément le plus grand de l'écran à l'ouverture de
 * /catalogue, et sans cela il n'était demandé qu'après le JavaScript (critique 7, m63).
 */
function renderCataloguePreload(data: SiteData, base: string): string {
  const firstProduct = data.catalogue.products[0]
  if (firstProduct === undefined) {
    return ''
  }
  const photo = data.media.products[firstProduct.code]
  if (photo === undefined) {
    return ''
  }
  return renderImagePreload(photo, 'card', base)
}

/** Préchargement du visuel principal d'une fiche, s'il s'agit d'une photo. */
function renderProductPreload(data: SiteData, productCode: string, base: string): string {
  const photo = data.media.products[productCode]
  if (photo === undefined) {
    return ''
  }
  return renderImagePreload(photo, 'product', base)
}

/** Balises de la page, suivies du préchargement s'il y en a un. */
function withPreload(tags: string, preload: string): string {
  if (preload === '') {
    return tags
  }
  return tags + '\n    ' + preload
}

/** Bloc <head> de l'accueil : balises de la page, puis préchargement de la photo d'en-tête. */
function renderHomeHead(data: SiteData, siteUrl: string, base: string): string {
  const tags = renderMetaTags(homeMeta(data.shop, data.catalogue), data.shop, siteUrl)
  const preload = renderHeroPreload(data.media, base)
  return withPreload(tags, preload)
}

function writePage(outDir: string, fileName: string, html: string): void {
  const file = path.join(outDir, fileName)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, html)
}

function renderSitemap(siteUrl: string, pages: PageMeta[]): string {
  const urls = pages.map((page) => `  <url><loc>${siteUrl}${page.path}</loc></url>`)
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n')
}

function renderRobots(siteUrl: string): string {
  const lines = ['User-agent: *', 'Allow: /']
  if (siteUrl !== '') {
    lines.push(`Sitemap: ${siteUrl}sitemap.xml`)
  }
  return lines.join('\n') + '\n'
}

/** Écrit les pages de chaque route à partir de index.html construit. */
function writeRoutePages(outDir: string, data: SiteData, siteUrl: string, base: string): void {
  const indexHtml = fs.readFileSync(path.join(outDir, 'index.html'), 'utf-8')
  // Les autres pages remplacent tout le bloc de l'accueil : elles ne préchargent pas sa photo.
  const homeHead = renderHomeHead(data, siteUrl, base)

  // Chaque page précharge sa propre photo principale (première carte du catalogue, visuel
  // de la fiche), quand elle existe.
  const pages: { fileName: string; meta: PageMeta; preload: string }[] = [
    {
      fileName: 'catalogue.html',
      meta: catalogueMeta(data.shop, data.catalogue),
      preload: renderCataloguePreload(data, base),
    },
  ]
  for (const product of data.catalogue.products) {
    const meta = productMeta(data.shop, data.catalogue, product)
    const preload = renderProductPreload(data, product.code, base)
    pages.push({ fileName: `article/${product.slug}.html`, meta, preload })
  }

  for (const page of pages) {
    const pageTags = renderMetaTags(page.meta, data.shop, siteUrl)
    const pageHead = withPreload(pageTags, page.preload)
    writePage(outDir, page.fileName, indexHtml.replace(homeHead, pageHead))
  }
  // Toute autre adresse (lien ancien, faute de frappe) charge l'application,
  // qui affiche sa propre page « introuvable » (sans précharger la photo de l'accueil).
  const homeTagsOnly = renderMetaTags(homeMeta(data.shop, data.catalogue), data.shop, siteUrl)
  writePage(outDir, '404.html', indexHtml.replace(homeHead, homeTagsOnly))
  writePage(outDir, 'robots.txt', renderRobots(siteUrl))

  if (siteUrl !== '') {
    const allPages = [homeMeta(data.shop, data.catalogue), ...pages.map((page) => page.meta)]
    writePage(outDir, 'sitemap.xml', renderSitemap(siteUrl, allPages))
  }
}

/** Nom de chaque famille du catalogue, par code ; « Autres articles » si le code est inconnu. */
function categoryNames(catalogue: Catalogue): Map<string, string> {
  const names = new Map<string, string>()
  for (const category of catalogue.categories) {
    names.set(category.code, category.name)
  }
  return names
}

/**
 * Journal du build (critique 2, M8 ; critique 3, M9, point 4) : pour CHAQUE article, le visuel
 * retenu (photo, type d'objet dessiné ou motif de famille). Luciano peut ainsi relire le
 * résultat de la table de mots-clés (src/data/object-types.ts) sur le vrai catalogue, et
 * repérer aussi bien un article sans dessin qu'un dessin discutable.
 */
function logVisualChoices(data: SiteData): void {
  const photoSet = new Set(Object.keys(data.media.products))
  const names = categoryNames(data.catalogue)
  const lines: string[] = []
  let neutralCount = 0
  for (const product of data.catalogue.products) {
    const familyName = names.get(product.category) ?? ''
    const familyKey = resolveFamilyKey(product.category, familyName)
    const objectType = detectObjectType(product.name, familyKey)
    let visual = 'motif de la famille'
    if (photoSet.has(product.code)) {
      visual = 'photo'
    } else if (objectType !== null) {
      visual = `dessin « ${objectType} »`
    } else {
      neutralCount += 1
    }
    lines.push(`${product.code} « ${product.name} » → ${visual}`)
  }
  const total = data.catalogue.products.length
  console.info(`[dlec] Visuels : ${total - neutralCount} articles sur ${total} avec photo ou dessin précis, ${neutralCount} avec le motif de leur famille`)
  for (const line of lines) {
    console.info(`[dlec]   ${line}`)
  }
}

/** Journal des photos d'accueil, de familles, de la boucle vidéo et de TikTok. */
function logMedia(data: SiteData): void {
  const media = data.media
  const familyCodes = Object.keys(media.families)
  const heroText = media.hero === null ? 'aucune (pile d’articles)' : `oui (${media.hero.sources.length} tailles)`
  const videoText = media.heroVideo === null ? 'aucune' : 'oui'
  const familyText = familyCodes.length === 0 ? 'aucune' : familyCodes.join(', ')
  console.info(`[dlec] Photo d’accueil : ${heroText} ; boucle vidéo : ${videoText}`)
  console.info(`[dlec] Photos de familles : ${familyText}`)
  const illustrationTypes = Object.keys(media.illustrations)
  const illustrationText = illustrationTypes.length === 0 ? 'aucune' : illustrationTypes.join(', ')
  console.info(`[dlec] Photos d’illustration : ${illustrationText}`)
  console.info(`[dlec] Vidéos TikTok affichées : ${media.tiktok.length}`)
}

/** Avertit si le bandeau de mise en avant cite un article ou une famille inconnus. */
function checkHighlight(data: SiteData): void {
  const highlight = data.shop.highlight
  if (highlight.text === '') {
    return
  }
  const productCodes = new Set(data.catalogue.products.map((product) => product.code))
  const familyCodes = new Set(data.catalogue.products.map((product) => product.category))
  if (highlight.productCode !== '' && !productCodes.has(highlight.productCode)) {
    console.warn(`[dlec] Mise en avant : article « ${highlight.productCode} » absent du catalogue, lien ignoré.`)
  }
  if (highlight.familyCode !== '' && !familyCodes.has(highlight.familyCode)) {
    console.warn(`[dlec] Mise en avant : famille « ${highlight.familyCode} » sans article, lien ignoré.`)
  }
}

export function dlecSite(options: Options): Plugin {
  let data = loadSiteData(options)
  let outDir = ''
  let base = '/'
  let isBuild = true
  console.info(`[dlec] Catalogue utilisé : ${path.basename(data.catalogueFile)}`)
  if ((process.env.DLEC_BOUTIQUE ?? '') !== '') {
    console.warn(`[dlec] Boutique de test (DLEC_BOUTIQUE) : ${shopFilePath(options)}`)
  }
  logVisualChoices(data)
  logMedia(data)
  checkHighlight(data)

  return {
    name: 'dlec-site',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir)
      base = config.base
      isBuild = config.command === 'build'
    },
    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_VIRTUAL_ID : null
    },
    load(id) {
      if (id !== RESOLVED_VIRTUAL_ID) {
        return null
      }
      // En développement, relecture à chaque chargement : une modification du JSON est prise
      // en compte. Au build, les données lues au démarrage servent (journal affiché une fois).
      if (!isBuild) {
        data = loadSiteData(options)
      }
      this.addWatchFile(data.catalogueFile)
      this.addWatchFile(shopFilePath(options))
      return renderVirtualModule(data)
    },
    transformIndexHtml(html) {
      const head = renderHomeHead(data, options.siteUrl, base)
      return html.replace(HEAD_PLACEHOLDER, head)
    },
    writeBundle() {
      writeRoutePages(outDir, data, options.siteUrl, base)
      pruneUnusedMedia(outDir, data.media)
    },
  }
}
