import { shop } from '../data/catalogue'

// Réseaux de la boutique : seulement ceux renseignés dans boutique.json.

export type SocialLink = { label: string; url: string }

export function socialLinks(): SocialLink[] {
  const links: SocialLink[] = []
  if (shop.tiktokUrl !== '') {
    links.push({ label: 'TikTok', url: shop.tiktokUrl })
  }
  if (shop.facebookUrl !== '') {
    links.push({ label: 'Facebook', url: shop.facebookUrl })
  }
  return links
}

/** Vrai si au moins un réseau est renseigné. */
export function hasSocialLinks(): boolean {
  return socialLinks().length > 0
}
