// Types du module virtuel « virtual:dlec-data », produit au build par plugins/dlec-site.ts.
// Le tsconfig fait pointer ce nom de module vers ce fichier (option « paths »).
import type { Catalogue, Shop } from './types'

export declare const catalogue: Catalogue
export declare const shop: Shop
/** Codes des articles qui ont une photo dans public/produits/. */
export declare const photoCodes: string[]
