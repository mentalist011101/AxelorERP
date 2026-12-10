import { m } from 'motion/react'
import type { ReactNode } from 'react'
import { EASE_SOFT } from '../lib/motion'

// Apparition douce au défilement (opacité + 12 px). Avec « réduire les animations »,
// MotionConfig (voir App.tsx) coupe le déplacement et ne garde que le fondu.

type Props = {
  children: ReactNode
  /** Rang dans une liste : décalage de 40 ms, plafonné à 8 éléments. */
  index?: number
  className?: string
}

const MAX_STAGGERED = 8

export function Reveal({ children, index = 0, className }: Props) {
  const delay = Math.min(index, MAX_STAGGERED - 1) * 0.04
  return (
    <m.div
      className={className}
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.4, ease: EASE_SOFT, delay }}
    >
      {children}
    </m.div>
  )
}
