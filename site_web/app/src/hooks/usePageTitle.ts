import { useEffect } from 'react'
import { shop } from '../data/catalogue'

// Titre de l'onglet par page (« Catalogue | DLEC Company »).

export function usePageTitle(pageTitle: string | null) {
  useEffect(() => {
    const shopName = shop.name === '' ? 'DLEC' : shop.name
    document.title = pageTitle === null ? shopName : `${pageTitle} | ${shopName}`
  }, [pageTitle])
}
