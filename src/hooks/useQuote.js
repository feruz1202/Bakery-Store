import { useQuery } from "@tanstack/react-query"
import { api } from "../lib/api"
import { useCart } from "../context/CartContext"

/**
 * Server-side price calculation for the current cart (subtotal, delivery, coupon, total).
 * If the saved coupon stops being valid (e.g. cart dropped below its minimum), we quote
 * without it and expose `couponError` instead of failing the whole checkout.
 */
export function useQuote({ deliveryMethod = "delivery" } = {}) {
  const cart = useCart()
  const code = cart.couponCode || undefined
  const items = cart.orderItems
  return useQuery({
    queryKey: ["quote", { items, couponCode: code, deliveryMethod }],
    queryFn: async () => {
      try {
        return await api("/orders/quote", { method: "POST", body: { items, couponCode: code, deliveryMethod } })
      } catch (err) {
        if (!code || err.status !== 400) throw err
        const q = await api("/orders/quote", { method: "POST", body: { items, deliveryMethod } })
        return { ...q, couponError: err.message }
      }
    },
    enabled: items.length > 0,
    placeholderData: (prev) => prev,
    retry: false,
    staleTime: 10_000,
  })
}
