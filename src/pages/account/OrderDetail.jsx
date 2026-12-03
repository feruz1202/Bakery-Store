import { useState } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ArrowLeft, RotateCcw, Phone } from "lucide-react"
import { api, imageUrl } from "../../lib/api"
import { useCart } from "../../context/CartContext"
import { useToast } from "../../context/ToastContext"
import { useDocumentTitle, useSettings } from "../../hooks/queries"
import { dateTime, ONLINE_METHODS, PAYMENT_METHODS, slotDate, slotLabel, som } from "../../lib/format"
import OrderTimeline from "../../components/OrderTimeline"
import { Button, ConfirmDialog, ErrorState, PageLoader, PaymentBadge, StatusBadge, Textarea } from "../../components/ui"

export default function OrderDetail() {
  const { id } = useParams()
  const qc = useQueryClient()
  const cart = useCart()
  const toast = useToast()
  const navigate = useNavigate()
  const { data: s } = useSettings()
  const [cancelOpen, setCancelOpen] = useState(false)
  const [reason, setReason] = useState("")

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["orders", "mine", id],
    queryFn: () => api(`/orders/mine/${id}`),
    // Keep an active order fresh while the customer watches
    refetchInterval: (q) => (["delivered", "cancelled"].includes(q.state.data?.order?.status) ? false : 30_000),
  })
  const o = data?.order
  useDocumentTitle(o ? `Order ${o.orderNumber}` : "Order")

  const cancel = useMutation({
    mutationFn: () => api(`/orders/mine/${id}/cancel`, { method: "POST", body: { reason: reason || undefined } }),
    onSuccess: () => {
      toast.success("Your order was cancelled")
      setCancelOpen(false)
      qc.invalidateQueries({ queryKey: ["orders"] })
    },
    onError: (e) => toast.error(e.message),
  })

  if (isLoading) return <PageLoader />
  if (isError) return <ErrorState error={error} onRetry={refetch} />

  const reorder = () => {
    o.items.forEach((i) => i.product && cart.add({ _id: i.product, name: i.name, price: i.price, image: i.image, stock: 50 }, i.quantity))
    toast.success("Items added to your cart. Prices and stock will be refreshed.")
    navigate("/cart")
  }
  const canCancel = ["pending", "confirmed"].includes(o.status)
  const needsPay = ONLINE_METHODS.includes(o.paymentMethod) && o.paymentStatus === "pending" && o.status !== "cancelled"
  const a = o.deliveryAddress || {}

  return (
    <div className="space-y-6">
      <Link to="/account/orders" className="inline-flex items-center gap-1 text-sm text-muted hover:text-cocoa"><ArrowLeft className="size-4" />All orders</Link>

      <div className="card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-mono text-xl font-semibold">{o.orderNumber || o._id}</p>
            <p className="mt-1 text-sm text-muted">Placed {dateTime(o.createdAt)}</p>
          </div>
          <div className="flex gap-2"><StatusBadge status={o.status} /><PaymentBadge status={o.paymentStatus} /></div>
        </div>
        <div className="mt-8"><OrderTimeline status={o.status} history={o.statusHistory} method={o.deliveryMethod} /></div>
        {o.cancelReason && <p className="mt-4 text-sm text-muted">Reason: {o.cancelReason}</p>}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="card p-6 text-sm">
          <h2 className="mb-3 font-semibold">{o.deliveryMethod === "pickup" ? "Pickup" : "Delivery"}</h2>
          <p className="font-medium">{slotDate(o.deliverySlot?.date)} · {slotLabel(o.deliverySlot?.time)}</p>
          <p className="mt-2">{a.firstName} {a.lastName} · {a.phone}</p>
          <p className="text-muted">{[a.address, a.district, a.city].filter(Boolean).join(", ")}</p>
          {a.notes && <p className="mt-2 rounded-lg bg-cream/60 p-2 text-muted">“{a.notes}”</p>}
        </div>
        <div className="card p-6 text-sm">
          <h2 className="mb-3 font-semibold">Payment</h2>
          <p>{PAYMENT_METHODS[o.paymentMethod] || "Cash on delivery"}{o.payment?.cardMask && <span className="text-muted"> · •••• {o.payment.cardMask.slice(-4)}</span>}</p>
          <div className="mt-4 space-y-1.5">
            <div className="flex justify-between"><span className="text-muted">Subtotal</span><span>{som(o.subtotal || o.totalPrice)}</span></div>
            {o.discount > 0 && <div className="flex justify-between text-emerald-700"><span>Discount {o.couponCode && `(${o.couponCode})`}</span><span>−{som(o.discount)}</span></div>}
            <div className="flex justify-between"><span className="text-muted">Delivery</span><span>{o.deliveryFee ? som(o.deliveryFee) : "Free"}</span></div>
            <div className="flex justify-between border-t border-line pt-2 text-base font-semibold"><span>Total</span><span>{som(o.totalPrice)}</span></div>
          </div>
        </div>
      </div>

      <div className="card p-6">
        <h2 className="mb-4 font-semibold">Items</h2>
        <ul className="divide-y divide-line">
          {o.items.map((i, idx) => (
            <li key={idx} className="flex items-center gap-4 py-3">
              <img src={imageUrl(i.image)} alt="" className="size-14 rounded-xl object-cover" />
              <span className="flex-1 text-sm"><span className="font-medium">{i.name}</span><br /><span className="text-muted">{som(i.price)} × {i.quantity}</span></span>
              <span className="text-sm font-semibold">{som(i.price * i.quantity)}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-wrap gap-3">
        {needsPay && <Button to={`/pay/${o.orderNumber}`}>Pay {som(o.totalPrice)}</Button>}
        <Button variant="soft" onClick={reorder}><RotateCcw className="size-4" />Order again</Button>
        {canCancel && <Button variant="danger-soft" onClick={() => setCancelOpen(true)}>Cancel order</Button>}
        {!canCancel && !["delivered", "cancelled"].includes(o.status) && s?.phone && (
          <Button variant="ghost" href={`tel:${s.phone.replace(/\s/g, "")}`}><Phone className="size-4" />Need to change something? Call us</Button>
        )}
      </div>

      <ConfirmDialog open={cancelOpen} onClose={() => setCancelOpen(false)} onConfirm={() => cancel.mutate()} loading={cancel.isPending} title="Cancel this order?" confirmLabel="Yes, cancel order" danger>
        <p className="mb-4">This can't be undone. If you paid already, we'll arrange a refund.</p>
        <Textarea label="Reason (optional)" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} />
      </ConfirmDialog>
    </div>
  )
}
