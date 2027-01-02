// Types du module virtuel « virtual:dlec-data », produit au build par plugins/dlec-site.ts.
// Le tsconfig fait pointer ce nom de module vers ce fichier (option « paths »).
import type { Catalogue, Media, Shop } from './types'

export declare const catalogue: Catalogue
export declare const shop: Shop
/** Photos (articles, familles, accueil), boucle vidéo et vidéos TikTok trouvées au build. */
export declare const media: Media
