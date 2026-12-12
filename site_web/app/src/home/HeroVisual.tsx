import { useEffect, useRef, useState } from 'react'
import { PauseIcon, PlayIcon } from '../components/icons'
import { Photo } from '../components/Photo'
import { media } from '../data/catalogue'
import type { ResponsiveImage } from '../data/types'
import { publicUrl } from '../lib/responsive-image'
import { HeroOrderScene } from './HeroOrderScene'

// Visuel de l'en-tête (RETOURS.md, 2026-12-10) :
// - la photo d'accueil (public/accueil/accueil.webp) si elle existait au build, chargée en
//   priorité et préchargée dans le <head> (plugins/dlec-site.ts) ;
// - par-dessus, la boucle vidéo (public/accueil/accueil.mp4) si elle existe, lancée seulement
//   quand l'utilisateur n'a demandé ni moins d'animations ni d'économie de données, et que sa
//   connexion n'est pas en 2G. preload="none" : rien n'est téléchargé avant le lancement ;
// - sinon, la scène illustrée de la commande, comme avant.
// Le titre et les boutons restent à côté du visuel, sur le fond sable : leur contraste ne
// dépend jamais de la photo (--ink sur --bg : 15,9:1).

/** Partie de l'API Network Information utilisée ici (absente de certains navigateurs). */
type NetworkInformation = {
  saveData?: boolean
  effectiveType?: string
}

const SLOW_CONNECTIONS = ['slow-2g', '2g']

/** Vrai si la boucle vidéo peut se lancer : pas de réduction des animations, pas de réseau lent. */
function canPlayHeroVideo(): boolean {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduceMotion) {
    return false
  }
  const connection = (navigator as Navigator & { connection?: NetworkInformation }).connection
  if (connection === undefined) {
    return true
  }
  if (connection.saveData === true) {
    return false
  }
  const effectiveType = connection.effectiveType ?? ''
  return !SLOW_CONNECTIONS.includes(effectiveType)
}

/** Image d'attente de la vidéo : la taille moyenne de la photo, souvent déjà en cache. */
function posterUrl(photo: ResponsiveImage): string {
  const middleIndex = Math.floor(photo.sources.length / 2)
  const middleSource = photo.sources[middleIndex] ?? photo
  return publicUrl(import.meta.env.BASE_URL, middleSource.path)
}

/** Bouton rond de taille fixe : passer de « lecture » à « pause » ne déplace rien (CLS nul). */
const PAUSE_BUTTON =
  'absolute right-3 bottom-3 grid size-11 place-items-center rounded-full bg-surface/90 text-ink shadow-raised hover:bg-surface'

/**
 * Attend la fin du chargement de la page avant de lancer la vidéo : elle ne dispute pas le
 * réseau aux images de la page (preload="none" : rien n'est téléchargé avant play()).
 */
function whenPageLoaded(callback: () => void): () => void {
  if (document.readyState === 'complete') {
    callback()
    return () => {}
  }
  window.addEventListener('load', callback, { once: true })
  return () => window.removeEventListener('load', callback)
}

/**
 * Boucle vidéo posée sur la photo. Elle n'apparaît qu'une fois lancée ; si le navigateur
 * refuse de la lire, la photo reste. Un bouton permet de l'arrêter (WCAG 2.2.2).
 */
function HeroLoop({ videoPath, photo }: { videoPath: string; photo: ResponsiveImage }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [hasFailed, setHasFailed] = useState(false)

  useEffect(() => {
    const video = videoRef.current
    if (video === null) {
      return
    }
    video.muted = true
    return whenPageLoaded(() => {
      video.play().catch(() => setHasFailed(true))
    })
  }, [])

  function togglePlayback() {
    const video = videoRef.current
    if (video === null) {
      return
    }
    if (video.paused) {
      video.play().catch(() => setHasFailed(true))
      return
    }
    video.pause()
  }

  if (hasFailed) {
    return null
  }
  return (
    <>
      <video
        ref={videoRef}
        src={publicUrl(import.meta.env.BASE_URL, videoPath)}
        poster={posterUrl(photo)}
        muted
        loop
        playsInline
        preload="none"
        aria-hidden="true"
        onPlaying={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        className="absolute inset-0 size-full object-cover"
      />
      <button
        type="button"
        onClick={togglePlayback}
        aria-label={isPlaying ? 'Mettre la vidéo en pause' : 'Lire la vidéo'}
        className={PAUSE_BUTTON}
      >
        {isPlaying ? <PauseIcon className="size-5" /> : <PlayIcon className="ml-0.5 size-5" />}
      </button>
    </>
  )
}

function HeroPhoto({ photo, className }: { photo: ResponsiveImage; className: string }) {
  const [videoAllowed] = useState(canPlayHeroVideo)
  const videoPath = media.heroVideo
  const showVideo = videoPath !== null && videoAllowed
  return (
    <div className={`relative overflow-hidden rounded-card bg-surface-muted ${className}`}>
      {/* Photo décorative : le titre voisin dit déjà la promesse de la boutique. */}
      <Photo image={photo} alt="" sizes="hero" priority className="absolute inset-0 size-full object-cover" />
      {showVideo ? <HeroLoop videoPath={videoPath} photo={photo} /> : null}
    </div>
  )
}

export function HeroVisual({ className = '' }: { className?: string }) {
  if (media.hero === null) {
    return <HeroOrderScene className={className} />
  }
  return <HeroPhoto photo={media.hero} className={className} />
}
