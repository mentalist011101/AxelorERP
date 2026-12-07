import path from 'node:path'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { dlecSite } from './plugins/dlec-site'

const appDir = path.dirname(fileURLToPath(import.meta.url))

/** Base d'URL : « /AxelorERP/ » sur GitHub Pages, « / » sur Render et en local. */
function resolveBase(): string {
  const raw = process.env.VITE_BASE ?? '/'
  const withLeadingSlash = raw.startsWith('/') ? raw : '/' + raw
  return withLeadingSlash.endsWith('/') ? withLeadingSlash : withLeadingSlash + '/'
}

function withTrailingSlash(url: string): string {
  return url.endsWith('/') ? url : url + '/'
}

/**
 * Adresse absolue du site, nécessaire pour l'image d'aperçu (og:image) et le sitemap.
 * Ordre : SITE_URL explicite, puis Render, puis GitHub Pages ; '' si inconnue (en local).
 */
function resolveSiteUrl(base: string): string {
  const explicitUrl = process.env.SITE_URL ?? ''
  if (explicitUrl !== '') {
    return withTrailingSlash(explicitUrl)
  }
  const renderUrl = process.env.RENDER_EXTERNAL_URL ?? ''
  if (renderUrl !== '') {
    return withTrailingSlash(renderUrl)
  }
  const githubOwner = process.env.GITHUB_REPOSITORY_OWNER ?? ''
  if (process.env.GITHUB_ACTIONS === 'true' && githubOwner !== '') {
    return `https://${githubOwner.toLowerCase()}.github.io${base}`
  }
  return ''
}

const base = resolveBase()

export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    dlecSite({
      siteDir: path.resolve(appDir, '..'),
      publicDir: path.resolve(appDir, 'public'),
      siteUrl: resolveSiteUrl(base),
    }),
  ],
  build: {
    target: 'es2020',
  },
})
