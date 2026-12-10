// Réglages communs des animations (inspiration.md, 2.5).

/** Courbe « sortie douce », la même que le jeton CSS --ease-soft. */
export const EASE_SOFT = [0.22, 1, 0.36, 1] as const

/** Ressort de la pastille du filtre actif. */
export const PILL_SPRING = { type: 'spring', stiffness: 400, damping: 32 } as const

/** Ressort du rebond du badge du panier. */
export const BADGE_SPRING = { type: 'spring', stiffness: 500, damping: 22 } as const
