import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { Tag, X } from "lucide-react"
import { api, imageUrl } from "../lib/api"
import { useCart } from "../context/CartContext"
import { useToast } from "../context/ToastContext"
import { som } from "../lib/format"
import { Button, Skeleton } from "./ui"

export function CouponBox({ quoteError }) {
  const cart = useCart()
  const toast = useToast()
  const qc = useQueryClient()
  const [code, setCode] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const apply = async () => {
    const c = code.trim().toUpperCase()
    if (!c) return
    setLoading(true)
    setError("")
    try {
      // Validate before saving so a bad code doesn't break the quote
      const q = await api("/orders/quote", { method: "POST", body: { items: cart.orderItems, couponCode: c } })
      cart.setCouponCode(c)
      qc.invalidateQueries({ queryKey: ["quote"] })
      toast.success(`Coupon ${c} applied — you save ${som(q.discount)}`)
      setCode("")
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  if (cart.couponCode) {
    return (
      <div>
        <div className={`flex items-center justify-between rounded-xl border border-dashed px-3 py-2.5 text-sm ${quoteError ? "border-amber-300 bg-amber-50 text-amber-900" : "border-emerald-300 bg-emerald-50 text-emerald-800"}`}>
          <span className="flex items-center gap-2 font-semibold"><Tag className="size-4" />{cart.couponCode}</span>
          <button onClick={() => cart.setCouponCode("")} className="hover:text-red-600" aria-label="Remove coupon"><X className="size-4" /></button>
        </div>
        {quoteError && <p className="mt-1.5 text-xs text-amber-800">{quoteError} — not applied.</p>}
      </div>
    )
  }
  return (
    // Not a <form>: this box is rendered inside the checkout form
    <div>
      <div className="flex gap-2">
        <input value={code} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); apply() } }} onChange={(e) => { setCode(e.target.value); setError("") }} placeholder="Coupon code" aria-label="Coupon code" className="input uppercase placeholder:normal-case" />
        <Button type="button" variant="soft" loading={loading} onClick={apply}>Apply</Button>
      </div>
      {error && <p className="mt-1.5 text-xs text-red-600">{error}</p>}
    </div>
  )
}

export function Totals({ quote, loading, showLines }) {
  if (loading && !quote) return <div className="space-y-2"><Skeleton className="h-4" /><Skeleton className="h-4" /><Skeleton className="h-6" /></div>
  if (!quote) return null
  const row = "flex justify-between text-sm"
  return (
    <div className="space-y-2.5">
      {showLines && (
        <ul className="mb-4 space-y-3 border-b border-line pb-4">
          {quote.lines.map((l) => (
            <li key={l.product} className="flex items-center gap-3 text-sm">
              <span className="relative shrink-0">
                <img src={imageUrl(l.image)} alt="" className="size-12 rounded-lg object-cover" />
                <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-cocoa text-[10px] font-bold text-white">{l.quantity}</span>
              </span>
              <span className="flex-1 truncate">{l.name}</span>
              <span className="font-medium">{som(l.price * l.quantity)}</span>
            </li>
          ))}
        </ul>
      )}
      <div className={row}><span className="text-muted">Subtotal</span><span>{som(quote.subtotal)}</span></div>
      {quote.discount > 0 && <div className={row}><span className="text-muted">Discount {quote.coupon && `(${quote.coupon.code})`}</span><span className="font-medium text-emerald-700">−{som(quote.discount)}</span></div>}
      <div className={row}><span className="text-muted">Delivery</span><span>{quote.deliveryFee === 0 ? <span className="font-medium text-emerald-700">Free</span> : som(quote.deliveryFee)}</span></div>
      <div className="flex justify-between border-t border-line pt-3 text-lg font-semibold"><span>Total</span><span>{som(quote.totalPrice)}</span></div>
    </div>
  )
}
