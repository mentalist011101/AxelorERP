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
}
