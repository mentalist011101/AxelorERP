import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { findProductByCode, hasPrice } from '../data/catalogue'
import type { Product } from '../data/types'
import { CartContext, type CartContextValue, type CartItem } from './cart-context'
import { clampToRange, loadCart, saveCart, type StoredCart, type StoredLine } from './storage'

/** Seuls les articles du catalogue qui ont un prix peuvent être au panier. */
function isOrderableCode(code: string): boolean {
  const product = findProductByCode(code)
  return product !== undefined && hasPrice(product)
}

function toItems(lines: StoredLine[]): CartItem[] {
  const items: CartItem[] = []
  for (const line of lines) {
    const product = findProductByCode(line.code)
    if (product !== undefined) {
      items.push({ product, quantity: line.quantity, lineTotal: product.price * line.quantity })
    }
  }
  return items
}

function addToLines(lines: StoredLine[], code: string, quantity: number): StoredLine[] {
  const existing = lines.find((line) => line.code === code)
  if (existing === undefined) {
    return [...lines, { code, quantity: clampToRange(quantity) }]
  }
  return lines.map((line) =>
    line.code === code ? { code, quantity: clampToRange(line.quantity + quantity) } : line,
  )
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<StoredCart>(() => loadCart(isOrderableCode))
  const [isOpen, setIsOpen] = useState(false)
  const [lastAdded, setLastAdded] = useState<Product | null>(null)

  // Sauvegarde à chaque modification, pour retrouver le panier après rechargement.
  useEffect(() => {
    saveCart(cart)
  }, [cart])

  const addItem = useCallback((product: Product, quantity: number) => {
    setCart((previous) => ({ ...previous, lines: addToLines(previous.lines, product.code, quantity) }))
    setLastAdded(product)
    setIsOpen(true)
  }, [])

  const setQuantity = useCallback((code: string, quantity: number) => {
    setCart((previous) => ({
      ...previous,
      lines: previous.lines.map((line) =>
        line.code === code ? { code, quantity: clampToRange(quantity) } : line,
      ),
    }))
  }, [])

  const removeItem = useCallback((code: string) => {
    setCart((previous) => ({
      ...previous,
      lines: previous.lines.filter((line) => line.code !== code),
    }))
    setLastAdded(null)
  }, [])

  const setCustomerName = useCallback((value: string) => {
    setCart((previous) => ({ ...previous, customerName: value }))
  }, [])

  const setDistrict = useCallback((value: string) => {
    setCart((previous) => ({ ...previous, district: value }))
  }, [])

  const openCart = useCallback(() => {
    setLastAdded(null)
    setIsOpen(true)
  }, [])

  const closeCart = useCallback(() => {
    setIsOpen(false)
  }, [])

  const value = useMemo<CartContextValue>(() => {
    const items = toItems(cart.lines)
    let itemCount = 0
    let total = 0
    for (const item of items) {
      itemCount += item.quantity
      total += item.lineTotal
    }
    const quantityOf = (code: string) => cart.lines.find((line) => line.code === code)?.quantity ?? 0
    return {
      items,
      itemCount,
      total,
      customerName: cart.customerName,
      district: cart.district,
      isOpen,
      lastAdded,
      addItem,
      setQuantity,
      removeItem,
      setCustomerName,
      setDistrict,
      openCart,
      closeCart,
      quantityOf,
    }
  }, [cart, isOpen, lastAdded, addItem, setQuantity, removeItem, setCustomerName, setDistrict, openCart, closeCart])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
