import { useEffect, useRef, useState } from 'react'
import { ExternalButton } from '../components/Button'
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
// Au clic, la vignette est remplacée par l'iframe du lecteur, et le focus passe au lecteur.
// Le lien « Voir sur TikTok » reste toujours là, en secours.
// La section est masquée tant que la liste est vide.

/** Lecteur officiel en iframe (sans script), lancé tout de suite puisque l'on vient de cliquer. */
function playerUrl(videoId: string): string {
  return `https://www.tiktok.com/player/v1/${encodeURIComponent(videoId)}?autoplay=1&rel=0`
}

function TikTokPlayer({ video }: { video: TikTokVideo }) {
  const frameRef = useRef<HTMLIFrameElement>(null)
  useEffect(() => {
    frameRef.current?.focus()
  }, [])
  return (
    <iframe
      ref={frameRef}
      src={playerUrl(video.id)}
      title={`Vidéo TikTok : ${video.title}`}
      allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
      className="absolute inset-0 size-full border-0"
    />
  )
}

/**
 * Vignette cliquable. Zoom de la photo et du disque au survol seulement avec motion-safe :
 * « motion-reduce:transform-none » n'annulait pas la propriété CSS « scale » (critique 7, M13).
 */
function TikTokThumbnail({ video, onPlay }: { video: TikTokVideo; onPlay: () => void }) {
  return (
    <button type="button" onClick={onPlay} className="group absolute inset-0 size-full" aria-label={`Lire la vidéo : ${video.title}`}>
      <Photo
        image={video.thumbnail}
        alt=""
        sizes="tiktok"
        className="size-full object-cover transition-transform duration-300 ease-out motion-safe:group-hover:scale-[1.04]"
      />
      <span aria-hidden="true" className="absolute inset-0 grid place-items-center">
        <span className="grid size-16 place-items-center rounded-full bg-surface/90 text-ink shadow-overlay transition-transform duration-200 motion-safe:group-hover:scale-110">
          <PlayIcon className="ml-1 size-7" />
        </span>
      </span>
    </button>
  )
}

function TikTokCard({ video }: { video: TikTokVideo }) {
  const [isPlaying, setIsPlaying] = useState(false)
  return (
    <article className="flex h-full flex-col gap-2">
      <div className="relative aspect-[9/16] overflow-hidden rounded-card bg-ink">
        {isPlaying ? <TikTokPlayer video={video} /> : <TikTokThumbnail video={video} onPlay={() => setIsPlaying(true)} />}
      </div>
      <h3 className="mt-1 line-clamp-2 font-semibold">{video.title}</h3>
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

/** Largeur d'une vignette : une et demie sur mobile, puis 3, puis 4 par rangée. */
const VIDEO_ITEM = 'w-[62%] shrink-0 snap-start sm:w-[40%] md:w-[31%] lg:w-[calc((100%-4.5rem)/4)]'

export function TikTokSection({ number }: { number: string }) {
  const videos = media.tiktok
  if (videos.length === 0) {
    return null
  }
  return (
    <section aria-labelledby="tiktok-titre" className="page-x mx-auto w-full max-w-content">
      <SectionHeading
        id="tiktok-titre"
        number={number}
        title="Vu sur TikTok"
        intro="Nos articles en vidéo. Chaque vidéo se charge seulement quand vous appuyez dessus."
        action={<AccountLink />}
      />
      <Rail previousLabel="Vidéos précédentes" nextLabel="Vidéos suivantes">
        {videos.map((video) => (
          <li key={video.id} className={VIDEO_ITEM}>
            <TikTokCard video={video} />
          </li>
        ))}
      </Rail>
    </section>
  )
}
