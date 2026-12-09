import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { api } from "../lib/api"
import { useToast } from "./ToastContext"

const CartCtx = createContext(null)
const KEY = "fc_cart_v2"
const MAX_QTY = 50

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "null")
    if (Array.isArray(saved)) return saved
    // Migrate the old cart format ({ ...product, quantity })
    const legacy = JSON.parse(localStorage.getItem("cart") || "[]")
    localStorage.removeItem("cart")
    localStorage.removeItem("currentPage")
    return legacy
      .filter((p) => p?._id)
      .map((p) => ({ productId: p._id, quantity: Math.max(1, Number(p.quantity) || 1), snapshot: pickSnapshot(p) }))
  } catch {
    return []
  }
}

const pickSnapshot = (p) => ({
  name: p.name,
  price: p.price,
  image: p.image,
  slug: p.slug,
  stock: p.stock,
  category: p.category,
})

export function CartProvider({ children }) {
  const toast = useToast()
  const [items, setItems] = useState(load)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [couponCode, setCouponCode] = useState(() => {
    try { return localStorage.getItem("fc_coupon") || "" } catch { return "" }
  })

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(items)) } catch { /* storage full or blocked */ }
  }, [items])
  useEffect(() => {
    try { couponCode ? localStorage.setItem("fc_coupon", couponCode) : localStorage.removeItem("fc_coupon") } catch { /* ignore */ }
  }, [couponCode])

  // Keep carts in sync across tabs
  useEffect(() => {
    const onStorage = (e) => e.key === KEY && setItems(load())
    window.addEventListener("storage", onStorage)
    return () => window.removeEventListener("storage", onStorage)
  }, [])

  // Live product data (price, stock, availability) for everything in the cart
  const ids = items.map((i) => i.productId).sort().join(",")
  const live = useQuery({
    queryKey: ["cart-products", ids],
    queryFn: () => api("/products", { params: { ids, limit: 60 } }),
    enabled: Boolean(ids),
    staleTime: 30_000,
  })

  const lines = useMemo(() => {
    const fresh = new Map((live.data?.items || []).map((p) => [p._id, p]))
    return items.map((i) => {
      const p = fresh.get(i.productId)
      const loaded = live.isSuccess
      const product = p ? { _id: p._id, ...pickSnapshot(p), available: p.available } : { _id: i.productId, ...i.snapshot }
      const unavailable = loaded && (!p || !p.available)
      const overStock = loaded && p && i.quantity > p.stock
      return { ...i, product, unavailable, overStock, maxQty: Math.min(MAX_QTY, p?.stock ?? MAX_QTY) }
    })
  }, [items, live.data, live.isSuccess])

  const add = useCallback((product, qty = 1) => {
    setItems((prev) => {
      const found = prev.find((i) => i.productId === product._id)
      const cap = Math.min(MAX_QTY, product.stock ?? MAX_QTY)
      if (found) {
        return prev.map((i) =>
          i.productId === product._id ? { ...i, quantity: Math.min(cap, i.quantity + qty), snapshot: pickSnapshot(product) } : i
        )
      }
      return [...prev, { productId: product._id, quantity: Math.min(cap, qty), snapshot: pickSnapshot(product) }]
    })
  }, [])

  const setQty = useCallback((productId, qty) => {
    setItems((prev) =>
      qty <= 0 ? prev.filter((i) => i.productId !== productId) : prev.map((i) => (i.productId === productId ? { ...i, quantity: Math.min(MAX_QTY, qty) } : i))
    )
  }, [])

  const remove = useCallback((productId) => setItems((prev) => prev.filter((i) => i.productId !== productId)), [])
  /** Put a removed line back where it was (undo). */
  const restore = useCallback((item, index) => setItems((prev) => (prev.some((i) => i.productId === item.productId) ? prev : [...prev.slice(0, index), item, ...prev.slice(index)])), [])
  const clear = useCallback(() => {
    setItems([])
    setCouponCode("")
  }, [])

  const value = useMemo(() => {
    const valid = lines.filter((l) => !l.unavailable)
    return {
      items,
      lines,
      count: items.reduce((s, i) => s + i.quantity, 0),
      estimatedSubtotal: valid.reduce((s, l) => s + (l.product.price || 0) * Math.min(l.quantity, l.maxQty), 0),
      hasProblems: lines.some((l) => l.unavailable || l.overStock),
      orderItems: valid.map((l) => ({ product: l.productId, quantity: Math.min(l.quantity, l.maxQty) })),
      loadingLive: live.isFetching,
      quantityOf: (id) => items.find((i) => i.productId === id)?.quantity || 0,
      add,
      setQty,
      remove,
      // animated undo: the line goes, a toast offers to put it back where it was
      removeWithUndo: (productId) => {
        const index = items.findIndex((i) => i.productId === productId)
        if (index < 0) return
        const item = items[index]
        const name = lines.find((l) => l.productId === productId)?.product?.name || "Item"
        remove(productId)
        toast.info(`${name} removed`, { action: { label: "Undo", onClick: () => restore(item, index) }, duration: 6000 })
      },
      clear,
      couponCode,
      setCouponCode,
      drawerOpen,
      openDrawer: () => setDrawerOpen(true),
      closeDrawer: () => setDrawerOpen(false),
      // Fix problem lines: drop unavailable, clamp quantities to stock
      fixProblems: () =>
        setItems((prev) =>
          prev
            .map((i) => {
              const l = lines.find((x) => x.productId === i.productId)
              if (!l || l.unavailable) return null
              return { ...i, quantity: Math.min(i.quantity, l.maxQty) }
            })
            .filter(Boolean)
        ),
    }
  }, [items, lines, live.isFetching, add, setQty, remove, restore, toast, clear, couponCode, drawerOpen])

  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>
}

export const useCart = () => useContext(CartCtx)
