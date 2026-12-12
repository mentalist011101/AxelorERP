import type { ReactNode } from 'react'

// Titre de section : numéro discret (« 01 »), titre H2, phrase d'appui et action facultatives.
// Dès 1024 px, l'action passe à droite du titre ; « stacked » la garde dessous, pour un titre
// posé dans une colonne étroite (« Vu sur TikTok » avec 3 vidéos).

type Props = {
  id: string
  number: string
  title: string
  intro?: string
  action?: ReactNode
  stacked?: boolean
}

const ROW_LAYOUT = 'mb-8 flex flex-col gap-4 lg:mb-10 lg:flex-row lg:items-end lg:justify-between'
const STACKED_LAYOUT = 'mb-8 flex flex-col items-start gap-4 lg:mb-0 lg:gap-6'

export function SectionHeading({ id, number, title, intro, action, stacked = false }: Props) {
  return (
    <div className={stacked ? STACKED_LAYOUT : ROW_LAYOUT}>
      <div className="max-w-2xl">
        <p className="text-sm font-semibold tracking-wide text-ink-muted tabular-nums">
          <span aria-hidden="true">/</span>
          {number}
        </p>
        <h2 id={id} className="text-heading mt-2 scroll-mt-24">
          {title}
        </h2>
        {intro === undefined ? null : <p className="mt-3 text-ink-muted lg:text-lg">{intro}</p>}
      </div>
      {action === undefined ? null : <div className="shrink-0">{action}</div>}
    </div>
  )
}
