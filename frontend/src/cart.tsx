import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'

const storageKey = 'eneba-demo-cart'
const CartContext = createContext<{ ids: number[]; add: (id: number) => void; remove: (ids: number[]) => void } | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const [ids, setIDs] = useState<number[]>(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
      if (!Array.isArray(saved)) return []
      return [...new Set(saved.filter(id => Number.isSafeInteger(id) && id > 0))].slice(0, 20)
    } catch {
      return []
    }
  })
  const update = useCallback((change: (previous: number[]) => number[]) => {
    setIDs(previous => {
      const next = change(previous)
      try { localStorage.setItem(storageKey, JSON.stringify(next)) } catch { /* Keep the in-memory cart. */ }
      return next
    })
  }, [])
  const remove = useCallback((removeIDs: number[]) => update(previous => previous.filter(id => !removeIDs.includes(id))), [update])
  return <CartContext.Provider value={{
    ids,
    add: id => update(previous => previous.includes(id) || previous.length >= 20 ? previous : [...previous, id]),
    remove,
  }}>{children}</CartContext.Provider>
}

export function useCart() {
  const cart = useContext(CartContext)
  if (!cart) throw new Error('CartProvider is missing')
  return cart
}
