export const som = (n) => `${Math.round(Number(n) || 0).toLocaleString("en-US").replace(/,/g, " ")} so'm`

export const date = (d, opts = { day: "numeric", month: "short", year: "numeric" }) =>
  d ? new Date(d).toLocaleDateString("en-GB", opts) : "—"

export const dateTime = (d) =>
  d ? new Date(d).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—"

/** "2026-12-01" → "Tue, 1 Dec" without timezone drift */
export const slotDate = (iso) => {
  if (!iso) return "—"
  const [y, m, d] = iso.split("-").map(Number)
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })
}

export const slotLabel = (s) => (s ? s.replace("-", " – ").replace(/(\d)(AM|PM)/g, "$1 $2") : "")

export const relTime = (d) => {
  const diff = (Date.now() - new Date(d).getTime()) / 1000
  if (diff < 60) return "just now"
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)}d ago`
  return date(d)
}

export const STATUS_META = {
  pending: { label: "Pending", tone: "amber" },
  confirmed: { label: "Confirmed", tone: "blue" },
  preparing: { label: "Baking", tone: "violet" },
  ready: { label: "Ready", tone: "teal" },
  out_for_delivery: { label: "Out for delivery", tone: "indigo" },
  delivered: { label: "Delivered", tone: "green" },
  cancelled: { label: "Cancelled", tone: "red" },
}

export const PAYMENT_META = {
  pending: { label: "Unpaid", tone: "amber" },
  paid: { label: "Paid", tone: "green" },
  failed: { label: "Failed", tone: "red" },
  refunded: { label: "Refunded", tone: "gray" },
}

export const PAYMENT_METHODS = { cash: "Cash on delivery", card_on_delivery: "Card on delivery", payme: "Payme", click: "Click", qr: "QR code", card: "Card" }
export const ONLINE_METHODS = ["payme", "click", "qr", "card"]

export const cn = (...c) => c.filter(Boolean).join(" ")
