import { useState } from "react"
import { useSearchParams } from "react-router-dom"
import { useMutation } from "@tanstack/react-query"
import { PackageSearch } from "lucide-react"
import { api, imageUrl } from "../lib/api"
import { useDocumentTitle } from "../hooks/queries"
import { slotDate, slotLabel, som } from "../lib/format"
import OrderTimeline from "../components/OrderTimeline"
import { Button, Input, StatusBadge } from "../components/ui"

export default function Track() {
  useDocumentTitle("Track your order")
  const [params] = useSearchParams()
  const [order, setOrder] = useState(params.get("order") || "")
  const [contact, setContact] = useState("")
  const m = useMutation({ mutationFn: () => api("/orders/track", { method: "POST", body: { order, contact } }) })
  const o = m.data?.order

  return (
    <div className="container-page max-w-3xl py-14">
      <div className="text-center">
        <PackageSearch className="mx-auto size-12 text-gold" />
        <h1 className="h-display mt-4 text-4xl">Track your order</h1>
        <p className="mt-2 text-muted">Enter your order number and the phone or email you used at checkout.</p>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); m.mutate() }} className="card mx-auto mt-8 grid max-w-xl gap-4 p-6 sm:grid-cols-2">
        <Input label="Order number" placeholder="FC-261201-ABC123" value={order} onChange={(e) => setOrder(e.target.value)} required className="uppercase" />
        <Input label="Phone or email" placeholder="+998 90 … or you@mail.com" value={contact} onChange={(e) => setContact(e.target.value)} required />
        <Button type="submit" loading={m.isPending} className="sm:col-span-2">Track order</Button>
        {m.isError && <p className="text-sm text-red-600 sm:col-span-2">{m.error.message}</p>}
      </form>

      {o && (
        <div className="card mt-10 p-6 animate-fade-in">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm text-muted">Order</p>
              <p className="font-mono text-lg font-semibold">{o.orderNumber}</p>
            </div>
            <StatusBadge status={o.status} />
          </div>
          <p className="mt-3 text-sm text-muted">{o.deliveryMethod === "pickup" ? "Pickup" : "Delivery"} on <strong className="text-cocoa">{slotDate(o.deliverySlot?.date)}</strong>, {slotLabel(o.deliverySlot?.time)}</p>
          <div className="mt-8"><OrderTimeline status={o.status} history={o.statusHistory} method={o.deliveryMethod} /></div>
          <ul className="mt-8 space-y-3 border-t border-line pt-6">
            {o.items.map((i, idx) => (
              <li key={idx} className="flex items-center gap-3 text-sm">
                <img src={imageUrl(i.image)} alt="" className="size-11 rounded-lg object-cover" />
                <span className="flex-1">{i.name} <span className="text-muted">× {i.quantity}</span></span>
                <span>{som(i.price * i.quantity)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex justify-between border-t border-line pt-4 font-semibold"><span>Total</span><span>{som(o.totalPrice)}</span></div>
        </div>
      )}
    </div>
  )
}
