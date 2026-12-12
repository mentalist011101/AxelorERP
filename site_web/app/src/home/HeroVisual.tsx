import { useEffect, useRef, useState, type RefObject } from 'react'
import { MEDIA_FOCUS_RING } from '../components/button-styles'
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
//   sur une connexion rapide (voir canPlayHeroVideo). preload="none" : rien n'est téléchargé
//   avant le lancement ;
// - sinon, la scène illustrée de la commande, comme avant.
// Le cadre de la photo et de la vidéo est en 4:3 à toutes les largeurs, la proportion produite
// par « npm run photos » : rien n'est coupé (critique 7, m64).
// Le titre et les boutons restent à côté du visuel, sur le fond sable : leur contraste ne
// dépend jamais de la photo (--ink sur --bg : 15,9:1).

/** Partie de l'API Network Information utilisée ici (absente de Safari et de Firefox). */
type NetworkInformation = {
  saveData?: boolean
  effectiveType?: string
}

/** Seul type de connexion où la boucle se lance quand le navigateur le donne. */
const FAST_CONNECTION = '4g'

/**
 * Vrai si la boucle vidéo peut se lancer (décision du 12/12, critique 7, m66) :
 * - jamais avec « réduire les animations » ni en économie de données (saveData) ;
 * - si le navigateur donne le type de connexion, seulement en 4G : en 3G (et en 2G), la
 *   photo seule reste, la boucle de 600 Ko n'est pas téléchargée ;
 * - si le navigateur ne le donne pas (Safari, Firefox), la boucle se lance : on ne peut pas
 *   savoir, et elle n'est demandée qu'après le chargement complet de la page.
 */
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
  if (effectiveType === '') {
    return true
  }
  return effectiveType === FAST_CONNECTION
}

/** Bouton rond de taille fixe : passer de « lecture » à « pause » ne déplace rien (CLS nul). */
const PAUSE_BUTTON = `absolute right-3 bottom-3 grid size-11 place-items-center rounded-full bg-surface/90 text-ink shadow-raised hover:bg-surface ${MEDIA_FOCUS_RING}`

/** Cadre du visuel : 4:3, comme la photo et la vidéo produites. */
const PHOTO_FRAME = 'relative aspect-[4/3] w-full overflow-hidden rounded-card bg-surface-muted'

/** Hauteur de la scène illustrée (dessin extensible, sans proportion imposée). */
const SCENE_HEIGHT = 'h-[22rem] sm:h-[26rem] lg:h-[32rem]'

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

type LoopProps = { videoPath: string; photoRef: RefObject<HTMLImageElement | null> }

/**
 * Boucle vidéo posée sur la photo. Elle apparaît en fondu une fois lancée ; si le navigateur
 * refuse de la lire, la photo reste. Un bouton permet de l'arrêter (WCAG 2.2.2).
 * Image d'attente (poster) : exactement la taille de la photo déjà choisie par srcset
 * (currentSrc), donc déjà téléchargée ; une taille fixe en faisait télécharger une seconde
 * (critique 7, m65).
 */
function HeroLoop({ videoPath, photoRef }: LoopProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  // Une fois lancée, la vidéo reste visible, même en pause (image figée).
  const [hasStarted, setHasStarted] = useState(false)
  const [hasFailed, setHasFailed] = useState(false)
  const [posterUrl, setPosterUrl] = useState<string | undefined>(undefined)

  useEffect(() => {
    const video = videoRef.current
    if (video === null) {
      return
    }
    video.muted = true
    return whenPageLoaded(() => {
      const photoUrl = photoRef.current?.currentSrc ?? ''
      if (photoUrl !== '') {
        setPosterUrl(photoUrl)
      }
      video.play().catch(() => setHasFailed(true))
    })
  }, [photoRef])

  function handlePlaying() {
    setIsPlaying(true)
    setHasStarted(true)
  }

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
  const visibility = hasStarted ? 'opacity-100' : 'opacity-0'
  return (
    <>
      <video
        ref={videoRef}
        src={publicUrl(import.meta.env.BASE_URL, videoPath)}
        poster={posterUrl}
        muted
        loop
        playsInline
        preload="none"
        aria-hidden="true"
        onPlaying={handlePlaying}
        onPause={() => setIsPlaying(false)}
        className={`absolute inset-0 size-full object-cover transition-opacity duration-500 ${visibility}`}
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
  const photoRef = useRef<HTMLImageElement>(null)
  const videoPath = media.heroVideo
  const showVideo = videoPath !== null && videoAllowed
  return (
    <div className={`${PHOTO_FRAME} ${className}`}>
      {/* Photo décorative : le titre voisin dit déjà la promesse de la boutique. */}
      <Photo image={photo} alt="" sizes="hero" load="priority" imageRef={photoRef} className="absolute inset-0 size-full object-cover" />
      {showVideo ? <HeroLoop videoPath={videoPath} photoRef={photoRef} /> : null}
    </div>
  )
}

export function HeroVisual({ className = '' }: { className?: string }) {
  if (media.hero === null) {
    return <HeroOrderScene className={`${SCENE_HEIGHT} ${className}`} />
  }
  return <HeroPhoto photo={media.hero} className={className} />
}
