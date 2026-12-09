import { Link } from "react-router-dom"
import { AlertTriangle, ArrowRight, ShoppingBag, Trash2, Lock } from "lucide-react"
import { collapse } from "../lib/motion"
import { useCart } from "../context/CartContext"
import { useDocumentTitle, useSettings } from "../hooks/queries"
import { useQuote } from "../hooks/useQuote"
import { imageUrl } from "../lib/api"
import { som } from "../lib/format"
import { CouponBox, Totals } from "../components/OrderSummary"
import { Button, EmptyState, QtyStepper } from "../components/ui"

export default function Cart() {
  useDocumentTitle("Your cart")
  const cart = useCart()
  const { data: s } = useSettings()
  const quote = useQuote()

  if (cart.lines.length === 0) {
    return (
      <div className="container-page py-10">
        <EmptyState icon={ShoppingBag} title="Your cart is empty" action={<Button to="/shop">Start shopping</Button>}>
          Looks like you haven't added anything yet. Our bakers have been busy!
        </EmptyState>
      </div>
    )
  }

  const remaining = Math.max(0, (s?.freeDeliveryThreshold || 0) - (quote.data?.subtotal ?? cart.estimatedSubtotal))
  const belowMin = s?.minOrderAmount > 0 && (quote.data?.subtotal ?? 0) < s.minOrderAmount

  return (
    <div className="container-page py-10">
      <h1 className="h-display text-display-s">Your cart</h1>
      <p className="mt-1 text-muted">{cart.count} item{cart.count === 1 ? "" : "s"}</p>

      {cart.hasProblems && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <span className="flex items-center gap-2"><AlertTriangle className="size-4" />Some items changed availability since you added them.</span>
          <Button size="sm" variant="soft" onClick={cart.fixProblems}>Update cart</Button>
        </div>
      )}

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px]">
        <ul className="divide-y divide-line border-y border-line">
          {cart.lines.map((l) => (
            <li key={l.productId} className="flex gap-4 py-5 sm:gap-6">
              <Link to={`/product/${l.product.slug || l.productId}`} className="shrink-0"><img src={imageUrl(l.product.image)} alt="" className="size-24 rounded-2xl object-cover sm:size-28" /></Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm capitalize text-muted">{l.product.category}</p>
                    <Link to={`/product/${l.product.slug || l.productId}`} className="font-display text-lg hover:text-gold">{l.product.name}</Link>
                    <p className="text-sm text-muted">{som(l.product.price)} each</p>
                  </div>
                  <p className="shrink-0 font-semibold">{som(l.product.price * l.quantity)}</p>
                </div>
                <div className="mt-auto flex items-center justify-between pt-3">
                  {l.unavailable ? (
                    <span className="text-sm font-medium text-red-600">No longer available</span>
                  ) : (
                    <QtyStepper value={l.quantity} max={l.maxQty} onChange={(q) => cart.setQty(l.productId, q)} />
                  )}
                  <button onClick={(e) => collapse(e.currentTarget.closest("li"), () => cart.removeWithUndo(l.productId))} className="flex items-center gap-1 text-sm text-muted hover:text-red-600"><Trash2 className="size-4" /><span className="hidden sm:inline">Remove</span></button>
                </div>
                {l.overStock && <p className="mt-2 text-xs text-amber-700">Only {l.maxQty} available</p>}
              </div>
            </li>
          ))}
        </ul>

        <aside className="h-fit space-y-5 lg:sticky lg:top-24">
          <div className="card p-6">
            <h2 className="h-display mb-4 text-xl">Order summary</h2>
            {remaining > 0 && <p className="mb-4 rounded-xl bg-cream/70 px-3 py-2 text-sm">Add <strong>{som(remaining)}</strong> more for free delivery</p>}
            <div className="mb-5"><CouponBox quoteError={quote.data?.couponError} /></div>
            {quote.isError ? <p className="text-sm text-red-600">{quote.error.message}</p> : <Totals quote={quote.data} loading={quote.isLoading} />}
            {belowMin && <p className="mt-3 text-sm text-red-600">Minimum order is {som(s.minOrderAmount)}</p>}
            <Button to={cart.hasProblems || belowMin ? undefined : "/checkout"} disabled={cart.hasProblems || belowMin} onClick={cart.hasProblems ? cart.fixProblems : undefined} size="lg" className="mt-6 w-full">
              {cart.hasProblems ? "Update cart to continue" : <>Proceed to checkout <ArrowRight className="size-4" /></>}
            </Button>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted"><Lock className="size-3" />Pay on delivery · cash or card</p>
          </div>
          <Link to="/shop" className="link block text-center text-sm">← Continue shopping</Link>
        </aside>
      </div>
    </div>
  )
}
