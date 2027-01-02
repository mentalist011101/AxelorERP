import { createContext, useContext } from 'react'
import type { Product } from '../data/types'

// Contrat du panier, partagé par tous les composants.

export type CartItem = {
  product: Product
  quantity: number
  lineTotal: number
}

export type CartState = {
  items: CartItem[]
  /** Nombre total de pièces (somme des quantités). */
  itemCount: number
  total: number
  customerName: string
  district: string
  isOpen: boolean
  /** Dernier article ajouté, pour la confirmation affichée dans le tiroir. */
  lastAdded: Product | null
}

export type CartActions = {
  addItem: (product: Product, quantity: number) => void
  setQuantity: (code: string, quantity: number) => void
  removeItem: (code: string) => void
  setCustomerName: (value: string) => void
  setDistrict: (value: string) => void
  openCart: () => void
  closeCart: () => void
  quantityOf: (code: string) => number
}

export type CartContextValue = CartState & CartActions

export const CartContext = createContext<CartContextValue | null>(null)

export function useCart(): CartContextValue {
  const value = useContext(CartContext)
  if (value === null) {
    throw new Error('useCart doit être utilisé dans <CartProvider>.')
  }
  return value
}
