import { LazyMotion, MotionConfig } from 'motion/react'
import type { MouseEvent } from 'react'
import { createBrowserRouter, Outlet, RouterProvider, ScrollRestoration, type Location } from 'react-router'
import { CartProvider } from './cart/CartProvider'
import { CartDrawer } from './components/cart/CartDrawer'
import { Footer } from './components/layout/Footer'
import { Header } from './components/layout/Header'
import { InfoBar } from './components/layout/InfoBar'
import { HomePage } from './pages/HomePage'
import { NotFoundPage } from './pages/NotFoundPage'

// Routage : BrowserRouter (URL propres) avec la base Vite (« /AxelorERP/ » ou « / »).
// Les URL ouvertes directement fonctionnent grâce aux pages générées au build
// (catalogue.html, article/<code>.html, 404.html) : voir plugins/dlec-site.ts.

/** Base sans « / » final, comme l'attend React Router : « /AxelorERP » ou « / ». */
function routerBasename(): string {
  const base = import.meta.env.BASE_URL
  if (base === '/') {
    return '/'
  }
  return base.replace(/\/$/, '')
}

/**
 * Pages du catalogue et de la fiche, chargées à la demande (critique 3, m27) : l'accueil,
 * page d'arrivée la plus fréquente, ne télécharge plus leur code. React Router attend le
 * fichier de la page avant de l'afficher.
 */
async function loadCataloguePage() {
  const module = await import('./pages/CataloguePage')
  return { Component: module.CataloguePage }
}

async function loadProductPage() {
  const module = await import('./pages/ProductPage')
  return { Component: module.ProductPage }
}

/** Fonctions d'animation chargées à part, après le premier affichage (JavaScript initial plus léger). */
function loadMotionFeatures() {
  return import('./lib/motion-features').then((module) => module.default)
}

/**
 * Clé de mémorisation du défilement. La toute première page d'un onglet porte toujours
 * la clé « default », même après le chargement d'une autre adresse : on la remplace par
 * l'adresse elle-même, pour qu'une nouvelle adresse s'ouvre en haut de page (critique 1, m21).
 */
function scrollKey(location: Location): string {
  if (location.key === 'default') {
    return location.pathname + location.search
  }
  return location.key
}

/** Lien d'évitement : envoie le focus clavier au contenu sans changer l'URL. */
function skipToContent(event: MouseEvent<HTMLAnchorElement>) {
  event.preventDefault()
  document.getElementById('contenu')?.focus()
}

function Layout() {
  return (
    <>
      <a
        href="#contenu"
        onClick={skipToContent}
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-3 focus:text-bg"
      >
        Aller au contenu
      </a>
      <InfoBar />
      <Header />
      <main id="contenu" tabIndex={-1} className="focus:outline-none">
        <Outlet />
      </main>
      <Footer />
      <CartDrawer />
      <ScrollRestoration getKey={scrollKey} />
    </>
  )
}

const router = createBrowserRouter(
  [
    {
      element: <Layout />,
      errorElement: <NotFoundPage />,
      // Ouverture directe du catalogue ou d'une fiche : page vide le temps de charger son
      // fichier (quelques kilo-octets, téléchargés en parallèle du code principal).
      hydrateFallbackElement: <div className="min-h-dvh" />,
      children: [
        { index: true, element: <HomePage /> },
        { path: 'catalogue', lazy: loadCataloguePage },
        { path: 'article/:slug', lazy: loadProductPage },
        { path: '*', element: <NotFoundPage /> },
      ],
    },
  ],
  { basename: routerBasename() },
)

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={loadMotionFeatures} strict>
        <CartProvider>
          <RouterProvider router={router} />
        </CartProvider>
      </LazyMotion>
    </MotionConfig>
  )
}
