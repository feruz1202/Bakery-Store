import { Link, useLocation, useParams } from "react-router-dom"
import { CheckCircle2, Copy } from "lucide-react"
import { useAuth } from "../context/AuthContext"
import { useToast } from "../context/ToastContext"
import { useDocumentTitle } from "../hooks/queries"
import { imageUrl } from "../lib/api"
import { PAYMENT_METHODS, slotDate, slotLabel, som } from "../lib/format"
import { Button } from "../components/ui"
import OrderTicket from "../components/OrderTicket"
import SaveDetailsCard from "../components/nudges/SaveDetailsCard"

export default function OrderSuccess() {
  useDocumentTitle("Order placed")
  const { orderNumber } = useParams()
  const { state } = useLocation()
  const { user } = useAuth()
  const toast = useToast()
  const order = state?.order

  const copy = () => {
    navigator.clipboard?.writeText(orderNumber).then(() => toast.success("Order number copied"), () => {})
  }

  const rows = order
    ? [
        [order.deliveryMethod === "pickup" ? "Pickup" : "Delivery", `${slotDate(order.deliverySlot.date)}, ${slotLabel(order.deliverySlot.time)}`],
        [order.deliveryMethod === "pickup" ? "Collect from" : "Address", [order.deliveryAddress.address, order.deliveryAddress.district].filter(Boolean).join(", ")],
        ["Payment", `${PAYMENT_METHODS[order.paymentMethod]}${order.paymentStatus === "paid" ? ", paid" : ""}`],
      ]
    : []

  return (
    <div className="container-page grid max-w-5xl gap-12 py-14 lg:grid-cols-12 lg:items-start lg:py-20">
      <div className="animate-fade-in lg:col-span-6 lg:pt-6">
        <CheckCircle2 className="size-10 text-emerald-700" strokeWidth={1.5} />
        <h1 className="h-display mt-5 text-display-s">Thank you{order?.deliveryAddress?.firstName ? `, ${order.deliveryAddress.firstName}` : ""}</h1>
        <p className="mt-4 max-w-md text-lead text-muted">Your order has been received. We’ll confirm it shortly{order?.deliveryAddress?.email && <> and send a receipt to <strong className="font-medium text-cocoa">{order.deliveryAddress.email}</strong></>}.</p>
        <button onClick={copy} className="mt-7 inline-flex items-center gap-2 rounded-xl bg-cream px-4 py-2.5 font-mono text-lg font-semibold transition-colors hover:bg-cream-dark">
          {orderNumber}<Copy className="size-4 text-muted" />
        </button>
        <p className="mt-2 text-sm text-muted">Keep this number to track your order</p>
        <div className="mt-8 flex flex-wrap gap-3">
          {user ? <Button to="/account/orders">View my orders</Button> : <Button to={`/track?order=${orderNumber}`}>Track this order</Button>}
          <Button variant="outline" to="/shop">Continue shopping</Button>
        </div>
        {order ? <SaveDetailsCard order={order} /> : !user && (
          <p className="mt-6 text-sm text-muted">
            <Link to="/register" className="link">Create an account</Link> to see your order history and check out faster next time.
          </p>
        )}
      </div>

      {order && (
        <div className="flex justify-center lg:col-span-6 lg:justify-end">
          <OrderTicket title="Farine & Co." note={`Order ${orderNumber}`} stamp={order?.paymentStatus === "paid" ? "Paid" : "Received"} rows={rows} code={orderNumber} className="max-w-sm rotate-[0.8deg]">
            <ul className="mt-5 space-y-3 border-t border-dashed border-line pt-4">
              {order.items.map((i) => (
                <li key={i.product} className="flex items-center gap-3">
                  <img src={imageUrl(i.image)} alt="" className="size-10 rounded-lg object-cover" />
                  <span className="flex-1">{i.name} <span className="text-muted">× {i.quantity}</span></span>
                  <span className="font-medium tabular-nums">{som(i.price * i.quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-1.5 border-t border-dashed border-line pt-4">
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="tabular-nums">{som(order.subtotal)}</dd></div>
              {order.discount > 0 && <div className="flex justify-between text-emerald-700"><dt>Discount</dt><dd className="tabular-nums">−{som(order.discount)}</dd></div>}
              <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd className="tabular-nums">{order.deliveryFee ? som(order.deliveryFee) : "Free"}</dd></div>
              <div className="flex justify-between pt-2 text-base font-semibold"><dt>Total</dt><dd className="tabular-nums">{som(order.totalPrice)}</dd></div>
            </dl>
          </OrderTicket>
        </div>
      )}
    </div>
  )
}
