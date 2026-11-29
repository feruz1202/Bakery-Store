// One-click "next step" for the common order flow (admin)
export const NEXT_STEP = {
  pending: { status: "confirmed", label: "Confirm" },
  confirmed: { status: "preparing", label: "Start baking" },
  preparing: { status: "out_for_delivery", label: "Dispatch", pickup: { status: "ready", label: "Mark ready" } },
  ready: { status: "delivered", label: "Complete" },
  out_for_delivery: { status: "delivered", label: "Delivered" },
}

export const nextStep = (o) => {
  const n = NEXT_STEP[o.status]
  if (!n) return null
  return o.deliveryMethod === "pickup" && n.pickup ? n.pickup : n
}

// Allowed transitions (mirrors the API)
export const FLOW = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["ready", "out_for_delivery", "cancelled"],
  ready: ["out_for_delivery", "delivered", "cancelled"],
  out_for_delivery: ["delivered", "cancelled"],
}

/** Only allow same-site relative redirects (prevents open-redirects via ?next=) */
export const safeNext = (next, fallback = "/") => (next && next.startsWith("/") && !next.startsWith("//") ? next : fallback)
