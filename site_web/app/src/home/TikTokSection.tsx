import { useEffect, useRef, useState } from 'react'
import { ExternalButton } from '../components/Button'
import { MEDIA_FOCUS_RING_INSET } from '../components/button-styles'
import { ExternalIcon, PlayIcon } from '../components/icons'
import { Photo } from '../components/Photo'
import { Rail } from '../components/Rail'
import { SectionHeading } from '../components/SectionHeading'
import { media, shop } from '../data/catalogue'
import type { TikTokVideo } from '../data/types'

// Section « Vu sur TikTok » (RETOURS.md, 2026-12-10) : 3 ou 4 vidéos de la boutique,
// déclarées dans boutique.json (« tiktok_videos ») et vérifiées au build.
// Règle de performance : le lecteur TikTok n'est chargé qu'au clic. Avant, la carte ne montre
// qu'une vignette servie par le site : aucune requête vers tiktok.com, aucun script embed.js.
// Au clic, l'iframe du lecteur se charge par-dessus la vignette, qui reste visible avec un
// indicateur « Chargement de la vidéo… » jusqu'à l'événement load de l'iframe (critique 7,
// m69 : plus de rectangle noir). Le focus passe au lecteur.
// Le lien « Voir sur TikTok » reste toujours là, en secours.
// La section est masquée tant que la liste est vide.

/** Au-delà de 3 vidéos, la rangée prend toute la largeur ; jusqu'à 3, le titre a sa colonne. */
const MAX_VIDEOS_BESIDE_TITLE = 3

type PlayerState = 'thumbnail' | 'loading' | 'ready'

/** Lecteur officiel en iframe (sans script), lancé tout de suite puisque l'on vient de cliquer. */
function playerUrl(videoId: string): string {
  return `https://www.tiktok.com/player/v1/${encodeURIComponent(videoId)}?autoplay=1&rel=0`
}

/** Nom de la vidéo pour les lecteurs d'écran, générique si elle n'a pas de titre. */
function videoName(video: TikTokVideo, position: number): string {
  if (video.title === '') {
    return `vidéo TikTok ${position}`
  }
  return video.title
}

type PlayerProps = { video: TikTokVideo; name: string; isReady: boolean; onLoad: () => void }

/** Iframe invisible tant qu'elle charge : la vignette et l'indicateur restent dessous. */
function TikTokPlayer({ video, name, isReady, onLoad }: PlayerProps) {
  const frameRef = useRef<HTMLIFrameElement>(null)
  useEffect(() => {
    frameRef.current?.focus()
  }, [])
  const visibility = isReady ? 'opacity-100' : 'opacity-0'
  return (
    <iframe
      ref={frameRef}
      src={playerUrl(video.id)}
      title={`Lecteur TikTok : ${name}`}
      allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
      onLoad={onLoad}
      className={`absolute inset-0 size-full border-0 transition-opacity duration-300 ${visibility}`}
    />
  )
}

/**
 * Indicateur d'attente posé sur la vignette : le disque de lecture devient un disque qui
 * tourne, à la même place, avec « Chargement de la vidéo… » dessous. Il ne tourne pas si
 * l'on réduit les animations (le texte suffit).
 */
function LoadingIndicator() {
  return (
    <span className="absolute inset-0 flex flex-col items-center justify-center gap-3">
      <span aria-hidden="true" className="grid size-16 place-items-center rounded-full bg-surface/90 shadow-overlay">
        <span className="size-7 animate-spin rounded-full border-[3px] border-line border-t-ink motion-reduce:animate-none" />
      </span>
      <span role="status" className="rounded-full bg-surface/90 px-3 py-1 text-xs font-semibold whitespace-nowrap text-ink">
        Chargement de la vidéo…
      </span>
    </span>
  )
}

/** Disque de lecture au centre de la vignette ; il grossit au survol, sauf en mouvement réduit. */
function PlayDisc() {
  return (
    <span aria-hidden="true" className="absolute inset-0 grid place-items-center">
      <span className="grid size-16 place-items-center rounded-full bg-surface/90 text-ink shadow-overlay transition-transform duration-200 motion-safe:group-hover:scale-110">
        <PlayIcon className="ml-1 size-7" />
      </span>
    </span>
  )
}

const THUMBNAIL_IMAGE = 'size-full object-cover transition-transform duration-300 ease-out motion-safe:group-hover:scale-[1.04]'

function TikTokThumbnail({ video, name, onPlay }: { video: TikTokVideo; name: string; onPlay: () => void }) {
  return (
    <button
      type="button"
      onClick={onPlay}
      aria-label={`Lire la vidéo : ${name}`}
      className={`group absolute inset-0 size-full rounded-card ${MEDIA_FOCUS_RING_INSET}`}
    >
      <Photo image={video.thumbnail} alt="" sizes="tiktok" className={THUMBNAIL_IMAGE} />
      <PlayDisc />
    </button>
  )
}

function TikTokCard({ video, position }: { video: TikTokVideo; position: number }) {
  const [state, setState] = useState<PlayerState>('thumbnail')
  const name = videoName(video, position)
  const isStarted = state !== 'thumbnail'
  return (
    <article className="flex h-full flex-col gap-2">
      <div className="relative aspect-[9/16] overflow-hidden rounded-card bg-ink">
        {isStarted ? (
          <>
            {/* Vignette figée et indicateur, jusqu'à ce que le lecteur soit prêt. */}
            {state === 'loading' ? (
              <>
                <Photo image={video.thumbnail} alt="" sizes="tiktok" className="size-full object-cover" />
                <LoadingIndicator />
              </>
            ) : null}
            <TikTokPlayer video={video} name={name} isReady={state === 'ready'} onLoad={() => setState('ready')} />
          </>
        ) : (
          <TikTokThumbnail video={video} name={name} onPlay={() => setState('loading')} />
        )}
      </div>
      {video.title === '' ? null : <h3 className="mt-1 line-clamp-2 font-semibold">{video.title}</h3>}
      <a
        href={video.url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold underline decoration-line-strong underline-offset-4 hover:decoration-ink"
      >
        Voir sur TikTok
        <ExternalIcon className="size-4" />
        <span className="sr-only"> (nouvel onglet)</span>
      </a>
    </article>
  )
}

/** Lien vers le compte de la boutique, seulement s'il est renseigné dans boutique.json. */
function AccountLink() {
  if (shop.tiktokUrl === '') {
    return null
  }
  return (
    <ExternalButton href={shop.tiktokUrl} variant="outline" size="sm">
      Notre compte TikTok
      <ExternalIcon className="size-4" />
      <span className="sr-only"> (nouvel onglet)</span>
    </ExternalButton>
  )
}

/**
 * Largeur d'une vignette (la même qu'une colonne de la grille dès 1024 px) :
 * - 4 vidéos : une et demie sur mobile, 2 et demie à 640 px, 3 et un bout à 768 px, puis 4 ;
 * - 3 vidéos : pareil sur mobile, puis 3 exactement dès 768 px. Dès 1024 px, le titre de la
 *   section prend la première des 4 colonnes et les vidéos les 3 autres : aucune colonne vide
 *   (critique 7, m68), et des vignettes de la même taille qu'avec 4 vidéos.
 * IMAGE_SIZES.tiktok (lib/responsive-image.ts) suit ces largeurs.
 */
const VIDEO_ITEM_FULL = 'w-[62%] shrink-0 snap-start sm:w-[40%] md:w-[31%] lg:w-[calc((100%-4.5rem)/4)]'
const VIDEO_ITEM_BESIDE_TITLE =
  'w-[62%] shrink-0 snap-start sm:w-[40%] md:w-[calc((100%-1.5rem)/3)] lg:w-[calc((100%-3rem)/3)]'

export function TikTokSection({ number }: { number: string }) {
  const videos = media.tiktok
  if (videos.length === 0) {
    return null
  }
  const besideTitle = videos.length <= MAX_VIDEOS_BESIDE_TITLE
  const sectionLayout = besideTitle ? 'lg:grid lg:grid-cols-4 lg:items-start lg:gap-6' : ''
  const itemWidth = besideTitle ? VIDEO_ITEM_BESIDE_TITLE : VIDEO_ITEM_FULL
  return (
    <section aria-labelledby="tiktok-titre" className={`page-x mx-auto w-full max-w-content ${sectionLayout}`}>
      <SectionHeading
        id="tiktok-titre"
        number={number}
        title="Vu sur TikTok"
        intro="Nos articles en vidéo. Chaque vidéo se charge seulement quand vous appuyez dessus."
        action={<AccountLink />}
        stacked={besideTitle}
      />
      <div className={besideTitle ? 'lg:col-span-3' : undefined}>
        <Rail previousLabel="Vidéos précédentes" nextLabel="Vidéos suivantes" bleed={besideTitle ? 'end' : 'both'}>
          {videos.map((video, index) => (
            <li key={video.id} className={itemWidth}>
              <TikTokCard video={video} position={index + 1} />
            </li>
          ))}
        </Rail>
      </div>
    </section>
  )
}
