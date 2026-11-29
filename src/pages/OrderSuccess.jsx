import { Link, useLocation, useParams } from "react-router-dom"
import { CheckCircle2, Copy } from "lucide-react"
import { useAuth } from "../context/AuthContext"
import { useToast } from "../context/ToastContext"
import { useDocumentTitle } from "../hooks/queries"
import { imageUrl } from "../lib/api"
import { PAYMENT_METHODS, slotDate, slotLabel, som } from "../lib/format"
import { Button } from "../components/ui"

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

  return (
    <div className="container-page max-w-2xl py-14">
      <div className="text-center animate-fade-in">
        <CheckCircle2 className="mx-auto size-16 text-emerald-600" />
        <h1 className="h-display mt-5 text-4xl">Thank you{order?.deliveryAddress?.firstName ? `, ${order.deliveryAddress.firstName}` : ""}!</h1>
        <p className="mt-3 text-muted">Your order has been received. We'll confirm it shortly{order?.deliveryAddress?.email && <> and send a receipt to <strong className="text-cocoa">{order.deliveryAddress.email}</strong></>}.</p>
        <button onClick={copy} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-cream px-4 py-2.5 font-mono text-lg font-semibold tracking-wide hover:bg-cream-dark">
          {orderNumber}<Copy className="size-4 text-muted" />
        </button>
        <p className="mt-2 text-xs text-muted">Keep this number to track your order</p>
      </div>

      {order && (
        <div className="card mt-10 divide-y divide-line">
          <div className="grid gap-4 p-5 text-sm sm:grid-cols-3">
            <div><p className="text-muted">{order.deliveryMethod === "pickup" ? "Pickup" : "Delivery"}</p><p className="font-semibold">{slotDate(order.deliverySlot.date)}</p><p>{slotLabel(order.deliverySlot.time)}</p></div>
            <div><p className="text-muted">{order.deliveryMethod === "pickup" ? "Collect from" : "Address"}</p><p className="font-semibold">{order.deliveryAddress.address}</p><p>{[order.deliveryAddress.district, order.deliveryAddress.city].filter(Boolean).join(", ")}</p></div>
            <div><p className="text-muted">Payment</p><p className="font-semibold">{PAYMENT_METHODS[order.paymentMethod]}</p><p>{som(order.totalPrice)}</p></div>
          </div>
          <ul className="space-y-3 p-5">
            {order.items.map((i) => (
              <li key={i.product} className="flex items-center gap-3 text-sm">
                <img src={imageUrl(i.image)} alt="" className="size-12 rounded-lg object-cover" />
                <span className="flex-1">{i.name} <span className="text-muted">× {i.quantity}</span></span>
                <span className="font-medium">{som(i.price * i.quantity)}</span>
              </li>
            ))}
          </ul>
          <div className="space-y-1.5 p-5 text-sm">
            <div className="flex justify-between"><span className="text-muted">Subtotal</span><span>{som(order.subtotal)}</span></div>
            {order.discount > 0 && <div className="flex justify-between text-emerald-700"><span>Discount</span><span>−{som(order.discount)}</span></div>}
            <div className="flex justify-between"><span className="text-muted">Delivery</span><span>{order.deliveryFee ? som(order.deliveryFee) : "Free"}</span></div>
            <div className="flex justify-between pt-2 text-base font-semibold"><span>Total</span><span>{som(order.totalPrice)}</span></div>
          </div>
        </div>
      )}

      <div className="mt-10 flex flex-wrap justify-center gap-3">
        {user ? <Button to="/account/orders">View my orders</Button> : <Button to={`/track?order=${orderNumber}`}>Track this order</Button>}
        <Button variant="outline" to="/shop">Continue shopping</Button>
      </div>
      {!user && (
        <p className="mt-8 text-center text-sm text-muted">
          <Link to="/register" className="link">Create an account</Link> to see your order history and check out faster next time.
        </p>
      )}
    </div>
  )
}
