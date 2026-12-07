import { useEffect, useState } from 'react'

// Position d'un élément (repéré par son id) par rapport à l'écran :
// « above » (déjà dépassé), « visible » ou « below » (pas encore atteint).
// Sert à la barre d'achat collante de la fiche article.

export type ScreenPosition = 'above' | 'visible' | 'below'

export function useScreenPosition(elementId: string): ScreenPosition {
  const [position, setPosition] = useState<ScreenPosition>('visible')

  useEffect(() => {
    const element = document.getElementById(elementId)
    if (element === null) {
      return
    }
    const observer = new IntersectionObserver((entries) => {
      const entry = entries[0]
      if (entry === undefined) {
        return
      }
      if (entry.isIntersecting) {
        setPosition('visible')
      } else if (entry.boundingClientRect.top < 0) {
        setPosition('above')
      } else {
        setPosition('below')
      }
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [elementId])

  return position
}
