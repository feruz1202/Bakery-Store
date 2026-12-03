import { useQuery } from "@tanstack/react-query"
import { api, API_URL } from "./api"

export const useCards = (enabled = true) =>
  useQuery({ queryKey: ["cards"], queryFn: () => api("/payments/cards"), select: (d) => d.items, enabled })

// Talks to Payme's card API. In test/live mode the browser calls Payme itself with
// the public merchant ID, so the card number never passes through our server;
// in demo mode the same calls go to the backend's simulator.
let id = 0
export async function cardRpc(cfg, method, params) {
  const url = cfg.cardApi === "demo" ? `${API_URL}/api/payments/demo/payme` : cfg.cardApi
  let res
  try {
    res = await fetch(new URL(url, window.location.origin), {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(cfg.cardApi === "demo" ? {} : { "X-Auth": cfg.paymeMerchantId }) },
      body: JSON.stringify({ id: ++id, method, params }),
    })
  } catch {
    throw new Error("Can't reach the payment provider. Check your connection and try again.")
  }
  const data = await res.json().catch(() => ({}))
  if (data.error) throw new Error(data.error.message?.en || data.error.message?.ru || "The card was declined")
  return data.result
}

export const saveCardToken = (token) => api("/payments/cards", { method: "POST", body: { token } })

export const formatCardNumber = (v) => v.replace(/\D/g, "").slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 ")
export const formatExpiry = (v) => {
  const d = v.replace(/\D/g, "").slice(0, 4)
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d
}
export const cardLabel = (c) => `${c.brand || "Card"} •••• ${c.last4}`
