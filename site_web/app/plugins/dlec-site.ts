// Plugin Vite du site DLEC.
// 1. Module virtuel « virtual:dlec-data » : catalogue, boutique et photos, lus et
//    nettoyés au build (aucun appel réseau, aucune donnée hors liste blanche).
// 2. Balises <head> de l'accueil (placeholder <!-- dlec:head --> dans index.html).
// 3. Après le build : une copie de index.html par page (catalogue.html,
//    article/<code>.html) avec son titre et sa description, plus 404.html.
//    GitHub Pages sert ainsi chaque URL directement (code 200), sans réécriture.

import fs from 'node:fs'
import path from 'node:path'
import type { Plugin } from 'vite'
import { resolveFamilyKey } from '../src/data/family-key'
import { detectObjectType } from '../src/data/object-types'
import type { Catalogue, Shop } from '../src/data/types'
import {
  cleanCatalogue,
  cleanShop,
  listPhotoCodes,
  pickCatalogueFile,
  readJson,
} from './clean-data'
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
  /** Dossier public/ de l'application (photos dans public/produits/). */
  publicDir: string
  /** Adresse absolue du site, terminée par « / », ou '' si inconnue. */
  siteUrl: string
}

type SiteData = {
  catalogue: Catalogue
  shop: Shop
  photoCodes: string[]
  catalogueFile: string
}

function loadSiteData(options: Options): SiteData {
  const catalogueFile = pickCatalogueFile(path.join(options.siteDir, 'data'))
  const shopFile = path.join(options.siteDir, 'config', 'boutique.json')
  return {
    catalogue: cleanCatalogue(readJson(catalogueFile)),
    shop: cleanShop(readJson(shopFile)),
    photoCodes: listPhotoCodes(path.join(options.publicDir, 'produits')),
    catalogueFile,
  }
}

function renderVirtualModule(data: SiteData): string {
  const lines = [
    `export const catalogue = ${JSON.stringify(data.catalogue)}`,
    `export const shop = ${JSON.stringify(data.shop)}`,
    `export const photoCodes = ${JSON.stringify(data.photoCodes)}`,
  ]
  return lines.join('\n')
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
function writeRoutePages(outDir: string, data: SiteData, siteUrl: string): void {
  const indexHtml = fs.readFileSync(path.join(outDir, 'index.html'), 'utf-8')
  const homeTags = renderMetaTags(homeMeta(data.shop, data.catalogue), data.shop, siteUrl)

  const pages: { fileName: string; meta: PageMeta }[] = [
    { fileName: 'catalogue.html', meta: catalogueMeta(data.shop, data.catalogue) },
  ]
  for (const product of data.catalogue.products) {
    const meta = productMeta(data.shop, data.catalogue, product)
    pages.push({ fileName: `article/${product.slug}.html`, meta })
  }

  for (const page of pages) {
    const pageTags = renderMetaTags(page.meta, data.shop, siteUrl)
    writePage(outDir, page.fileName, indexHtml.replace(homeTags, pageTags))
  }
  // Toute autre adresse (lien ancien, faute de frappe) charge l'application,
  // qui affiche sa propre page « introuvable ».
  writePage(outDir, '404.html', indexHtml)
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
  const photoSet = new Set(data.photoCodes)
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

export function dlecSite(options: Options): Plugin {
  let data = loadSiteData(options)
  let outDir = ''
  console.info(`[dlec] Catalogue utilisé : ${path.basename(data.catalogueFile)}`)
  logVisualChoices(data)

  return {
    name: 'dlec-site',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir)
    },
    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_VIRTUAL_ID : null
    },
    load(id) {
      if (id !== RESOLVED_VIRTUAL_ID) {
        return null
      }
      // Relecture à chaque chargement : en développement, une modification du JSON est prise en compte.
      data = loadSiteData(options)
      this.addWatchFile(data.catalogueFile)
      this.addWatchFile(path.join(options.siteDir, 'config', 'boutique.json'))
      return renderVirtualModule(data)
    },
    transformIndexHtml(html) {
      const tags = renderMetaTags(homeMeta(data.shop, data.catalogue), data.shop, options.siteUrl)
      return html.replace(HEAD_PLACEHOLDER, tags)
    },
    writeBundle() {
      writeRoutePages(outDir, data, options.siteUrl)
    },
  }
}
