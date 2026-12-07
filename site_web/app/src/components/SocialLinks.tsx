import { socialLinks } from '../lib/social'
import { ExternalIcon } from './icons'

// Liens TikTok et Facebook : rendus seulement s'ils sont renseignés dans boutique.json.
// Texte seul (aucun logo de marque).

export function SocialLinks({ className = '' }: { className?: string }) {
  const links = socialLinks()
  if (links.length === 0) {
    return null
  }
  return (
    <ul className={`flex flex-wrap gap-2 ${className}`}>
      {links.map((link) => (
        <li key={link.label}>
          <a
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-on-dark-muted/50 px-4 text-sm font-semibold hover:border-bg"
          >
            {link.label}
            <ExternalIcon className="size-4" />
            <span className="sr-only"> (nouvel onglet)</span>
          </a>
        </li>
      ))}
    </ul>
  )
}
