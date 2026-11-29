import { Check, X, Clock, ChefHat, PackageCheck, Bike, Home, ClipboardCheck } from "lucide-react"
import { cn, dateTime, STATUS_META } from "../lib/format"

const STEPS_DELIVERY = ["pending", "confirmed", "preparing", "out_for_delivery", "delivered"]
const STEPS_PICKUP = ["pending", "confirmed", "preparing", "ready", "delivered"]
const ICONS = { pending: Clock, confirmed: ClipboardCheck, preparing: ChefHat, ready: PackageCheck, out_for_delivery: Bike, delivered: Home }

export default function OrderTimeline({ status, history = [], method = "delivery" }) {
  if (status === "cancelled") {
    const at = history.find((h) => h.status === "cancelled")?.at
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-800">
        <X className="size-5" />
        <div><p className="font-semibold">Order cancelled</p>{at && <p className="text-xs">{dateTime(at)}</p>}</div>
      </div>
    )
  }
  const steps = method === "pickup" ? STEPS_PICKUP : STEPS_DELIVERY
  // "ready" can happen in a delivery flow too; map it onto the closest step
  const idx = Math.max(steps.indexOf(status), status === "ready" ? steps.indexOf("preparing") : -1)
  const when = (s) => history.find((h) => h.status === s)?.at

  return (
    <ol className="grid gap-4 sm:grid-cols-5 sm:gap-0">
      {steps.map((s, i) => {
        const done = i <= idx
        const Icon = done && i < idx ? Check : ICONS[s]
        const label = s === "delivered" && method === "pickup" ? "Collected" : STATUS_META[s].label
        return (
          <li key={s} className="relative flex items-center gap-3 sm:flex-col sm:text-center">
            {i > 0 && <span className={cn("absolute -top-4 left-[19px] h-4 w-0.5 sm:left-auto sm:right-1/2 sm:top-5 sm:h-0.5 sm:w-full", done ? "bg-gold" : "bg-cream-dark")} aria-hidden />}
            <span className={cn("relative z-10 grid size-10 shrink-0 place-items-center rounded-full border-2 transition", done ? "border-gold bg-gold text-white" : "border-cream-dark bg-white text-muted", i === idx && "ring-4 ring-gold/20")}>
              <Icon className="size-4" />
            </span>
            <div className="sm:mt-2">
              <p className={cn("text-sm font-semibold", !done && "text-muted")}>{label}</p>
              {when(s) && <p className="text-xs text-muted">{dateTime(when(s))}</p>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
