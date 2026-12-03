import { Flame, Wheat, Truck, Clock, Leaf, MapPin, HandHeart, Users, Star, Gift, Coffee, CakeSlice } from "lucide-react"

// Icons the admin can pick for homepage "promise" cards and About-page values
export const CONTENT_ICONS = {
  flame: { icon: Flame, label: "Flame" },
  wheat: { icon: Wheat, label: "Wheat" },
  truck: { icon: Truck, label: "Delivery truck" },
  clock: { icon: Clock, label: "Clock" },
  leaf: { icon: Leaf, label: "Leaf" },
  map: { icon: MapPin, label: "Map pin" },
  heart: { icon: HandHeart, label: "Heart" },
  users: { icon: Users, label: "People" },
  star: { icon: Star, label: "Star" },
  gift: { icon: Gift, label: "Gift" },
  coffee: { icon: Coffee, label: "Coffee" },
  cake: { icon: CakeSlice, label: "Cake" },
}

export const contentIcon = (name) => CONTENT_ICONS[name]?.icon || Star

/** Fill {placeholders} in admin-written text with live store settings */
export function fillText(text, s = {}) {
  const som = (n) => `${Math.round(Number(n) || 0).toLocaleString("en-US").replace(/,/g, " ")} so'm`
  const values = {
    deliveryFee: som(s.deliveryFee),
    freeDeliveryThreshold: som(s.freeDeliveryThreshold),
    cutoff: s.sameDayCutoffHour ?? 18,
    maxDaysAhead: s.maxDaysAhead ?? 14,
    phone: s.phone || "",
    storeName: s.storeName || "",
  }
  return String(text || "").replace(/\{(\w+)\}/g, (m, k) => (k in values ? values[k] : m))
}
