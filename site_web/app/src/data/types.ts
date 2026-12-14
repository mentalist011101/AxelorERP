// Types partagés entre le site (navigateur) et le plugin de build (Node).
// Ils décrivent les données PUBLIQUES uniquement : aucun prix d'achat, coût,
// marge, quantité exacte ni fournisseur n'y a sa place.

export type Availability = 'en_stock' | 'stock_faible' | 'sur_commande' | 'inconnu'

export type Category = {
  code: string
  name: string
}

export type Product = {
  code: string
  /** Segment d'URL de la fiche, dérivé du code (voir lib/slug.ts). */
  slug: string
  name: string
  category: string
  /** Prix de vente en FCFA ; 0 signifie « prix sur demande ». */
  price: number
  availability: Availability
  description: string | null
}

export type Catalogue = {
  generatedAt: string
  source: string
  categories: Category[]
  products: Product[]
}

/** Coordonnées publiques de la boutique (config/boutique.json, nettoyé au build). */
export type Shop = {
  name: string
  legalName: string
  slogan: string
  city: string
  address: string
  /** Chiffres seulement, sans « + » ni espace ; chaîne vide si non renseigné. */
  whatsappNumber: string
  phoneDisplay: string
  tiktokUrl: string
  facebookUrl: string
  delivery: string
  openingHours: string
  /** Délai de livraison à Yaoundé (« 24 à 48 h ») ; chaîne vide si non renseigné. */
  deliveryDelay: string
  /** Bandeau de mise en avant de l'accueil ; texte vide = bandeau masqué. */
  highlight: Highlight
}

/** Bandeau de mise en avant (boutique.json, « mise_en_avant »). */
export type Highlight = {
  text: string
  /** Code d'article vers lequel mène le bandeau, ou chaîne vide. */
  productCode: string
  /** Code de famille, utilisé si aucun article n'est indiqué ; chaîne vide sinon. */
  familyCode: string
}

/** Une taille disponible d'une photo ; chemin relatif à la base du site (« produits/VEL-001-400w.webp »). */
export type ImageSource = {
  path: string
  width: number
  height: number
}

/**
 * Photo prête pour <img srcset> : la plus grande taille (src, width, height),
 * puis toutes les tailles trouvées au build, de la plus petite à la plus grande.
 */
export type ResponsiveImage = {
  path: string
  width: number
  height: number
  sources: ImageSource[]
}

/** Vidéo TikTok de la section « Vu sur TikTok », validée au build. */
export type TikTokVideo = {
  /** Identifiant numérique de la vidéo, tiré de son adresse. */
  id: string
  url: string
  /** Titre court affiché sous la vignette ; '' si boutique.json n'en donne pas. */
  title: string
  thumbnail: ResponsiveImage
}

/** Photos et vidéos trouvées dans public/ au build (aucune requête vers un fichier absent). */
export type Media = {
  /** Photo de chaque article, par code. */
  products: Record<string, ResponsiveImage>
  /** Photo de chaque famille, par code de famille. */
  families: Record<string, ResponsiveImage>
  /**
   * Photos d'illustration libres de droits (public/illustrations/<type>.webp), par type
   * d'objet (data/object-types.ts) : elles montrent le genre d'article, pas l'article vendu,
   * et sont toujours signalées comme telles (docs/credits.md).
   */
  illustrations: Record<string, ResponsiveImage>
  /** Photo d'en-tête de l'accueil, ou null. */
  hero: ResponsiveImage | null
  /** Boucle vidéo de l'en-tête (chemin relatif à la base), ou null. */
  heroVideo: string | null
  tiktok: TikTokVideo[]
}
