// Vidéos de la section « Vu sur TikTok » (boutique.json, champ « tiktok_videos »).
// Chaque entrée est vérifiée au build ; une entrée invalide est ignorée avec un avertissement,
// sans arrêter le build. Format d'une entrée :
//   { "url": "https://www.tiktok.com/@compte/video/<id>", "vignette": "tiktok/1.webp", "titre": "…" }

import type { ResponsiveImage, TikTokVideo } from '../src/data/types'

/** Au-delà, la section deviendrait une galerie : 3 ou 4 vidéos suffisent (RETOURS.md). */
export const MAX_TIKTOK_VIDEOS = 4

/** Titre court : au-delà, il ne tient plus sous la vignette. */
const MAX_TITLE_LENGTH = 80

/** Adresse d'une vidéo : https://www.tiktok.com/@compte/video/<identifiant numérique>. */
const TIKTOK_VIDEO_URL = /^https:\/\/(?:www\.|m\.)?tiktok\.com\/@([A-Za-z0-9._-]+)\/video\/(\d{5,25})(?:[/?#].*)?$/

type FindImage = (relativePath: string) => ResponsiveImage | null

type ParsedUrl = { account: string; id: string }

function asText(value: unknown): string {
  if (typeof value !== 'string') {
    return ''
  }
  return value.replace(/\s+/g, ' ').trim()
}

/** Compte et identifiant tirés de l'adresse, ou null si l'adresse n'est pas celle d'une vidéo. */
export function parseTikTokUrl(url: string): ParsedUrl | null {
  const match = TIKTOK_VIDEO_URL.exec(url)
  if (match === null) {
    return null
  }
  const account = match[1] ?? ''
  const id = match[2] ?? ''
  return { account, id }
}

/** Chemin de vignette sûr : relatif à public/, en .webp, sans remontée de dossier (« .. »). */
function cleanThumbnailPath(value: unknown): string | null {
  const text = asText(value).replace(/^\/+/, '')
  const isWebp = text.toLowerCase().endsWith('.webp')
  const goesUp = text.split('/').includes('..')
  if (text === '' || !isWebp || goesUp) {
    return null
  }
  return text
}

function warn(position: number, reason: string): void {
  console.warn(`[dlec] Vidéo TikTok n° ${position} ignorée : ${reason}`)
}

/** Une entrée de la liste, vérifiée ; null (avec avertissement) si elle est invalide. */
function cleanVideo(raw: unknown, position: number, findImage: FindImage): TikTokVideo | null {
  if (typeof raw !== 'object' || raw === null) {
    warn(position, 'ce n’est pas un objet { url, vignette, titre }.')
    return null
  }
  const record = raw as Record<string, unknown>
  const url = asText(record.url)
  const parsed = parseTikTokUrl(url)
  if (parsed === null) {
    warn(position, `adresse invalide « ${url} » (attendu : https://www.tiktok.com/@compte/video/<numéro>).`)
    return null
  }
  const thumbnailPath = cleanThumbnailPath(record.vignette)
  if (thumbnailPath === null) {
    warn(position, 'vignette invalide : chemin dans public/, en .webp, sans « .. » (exemple : « tiktok/1.webp », produite par npm run photos).')
    return null
  }
  const thumbnail = findImage(thumbnailPath)
  if (thumbnail === null) {
    warn(position, `la vignette public/${thumbnailPath} n’existe pas (lancer npm run photos).`)
    return null
  }
  // Sans titre, aucun texte de remplissage : la carte n'affiche rien sous la vignette, et
  // le site donne un nom accessible générique au bouton de lecture (critique 7, m68).
  let title = asText(record.titre)
  if (title.length > MAX_TITLE_LENGTH) {
    console.warn(`[dlec] Vidéo TikTok n° ${position} : titre de plus de ${MAX_TITLE_LENGTH} caractères, raccourci.`)
    title = title.slice(0, MAX_TITLE_LENGTH - 1).trimEnd() + '…'
  }
  const canonicalUrl = `https://www.tiktok.com/@${parsed.account}/video/${parsed.id}`
  return { id: parsed.id, url: canonicalUrl, title, thumbnail }
}

/** Liste validée des vidéos (4 au plus), dans l'ordre de boutique.json. */
export function cleanTikTokVideos(raw: unknown, findImage: FindImage): TikTokVideo[] {
  if (raw === undefined) {
    return []
  }
  if (!Array.isArray(raw)) {
    console.warn('[dlec] « tiktok_videos » doit être une liste : section TikTok masquée.')
    return []
  }
  const videos: TikTokVideo[] = []
  let position = 0
  for (const item of raw) {
    position += 1
    const video = cleanVideo(item, position, findImage)
    if (video !== null) {
      videos.push(video)
    }
  }
  if (videos.length > MAX_TIKTOK_VIDEOS) {
    console.warn(`[dlec] ${videos.length} vidéos TikTok valides : seules les ${MAX_TIKTOK_VIDEOS} premières sont affichées.`)
  }
  return videos.slice(0, MAX_TIKTOK_VIDEOS)
}
