import type { CSSProperties } from 'react'

// Épaisseur du trait des dessins, en pixels d'écran (critique 3, m42) : la même dans le héros,
// les tuiles de familles, les cartes et la fiche, grâce à la classe « line-art »
// (vector-effect: non-scaling-stroke, voir styles/index.css).

/** Trait principal : 2,5 px, ou la valeur de --line-art-width posée par un parent. */
export const LINE_WIDTH = 'var(--line-art-width, 2.5px)'

/** Style d'un trait plus fin ou plus épais que le trait principal (0,6 = 60 %). */
export function lineWidth(ratio: number): CSSProperties {
  return { strokeWidth: `calc(${LINE_WIDTH} * ${ratio})` }
}
