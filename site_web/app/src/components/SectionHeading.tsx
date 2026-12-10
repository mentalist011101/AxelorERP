import type { ReactNode } from 'react'

// Titre de section : numéro discret (« 01 »), titre H2, phrase d'appui et action facultatives.

type Props = {
  id: string
  number: string
  title: string
  intro?: string
  action?: ReactNode
}

export function SectionHeading({ id, number, title, intro, action }: Props) {
  return (
    <div className="mb-8 flex flex-col gap-4 lg:mb-10 lg:flex-row lg:items-end lg:justify-between">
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
