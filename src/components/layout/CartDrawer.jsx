import { useEffect } from "react"
import { Link, useLocation } from "react-router-dom"
import { ShoppingBag, Trash2, X, AlertCircle } from "lucide-react"
import { useCart } from "../../context/CartContext"
import { useSettings } from "../../hooks/queries"
import { imageUrl } from "../../lib/api"
import { cn, som } from "../../lib/format"
import { collapse } from "../../lib/motion"
import { Button, EmptyState, QtyStepper } from "../ui"

export default function CartDrawer() {
  const cart = useCart()
  const { data: s } = useSettings()
  const location = useLocation()
  const { drawerOpen, closeDrawer } = cart

  useEffect(() => closeDrawer(), [location.pathname]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!drawerOpen) return
    const onKey = (e) => e.key === "Escape" && closeDrawer()
    document.addEventListener("keydown", onKey)
    document.body.style.overflow = "hidden"
    return () => {
      document.removeEventListener("keydown", onKey)
      document.body.style.overflow = ""
    }
  }, [drawerOpen, closeDrawer])

  const threshold = s?.freeDeliveryThreshold || 0
  const remaining = Math.max(0, threshold - cart.estimatedSubtotal)
  const pct = threshold ? Math.min(100, (cart.estimatedSubtotal / threshold) * 100) : 100

  return (
    // Always mounted: opening and closing are transitions, so a quick close mid-slide simply reverses
    <div className={cn("fixed inset-0 z-[80]", !drawerOpen && "pointer-events-none")} inert={!drawerOpen}>
      <div className={cn("absolute inset-0 bg-midnight/50 transition-opacity duration-300", drawerOpen ? "opacity-100" : "opacity-0")} onClick={closeDrawer} />
      <aside role="dialog" aria-modal="true" aria-label="Shopping cart" className={cn("absolute inset-y-2 right-2 flex w-[calc(100%-1rem)] max-w-md flex-col overflow-hidden rounded-[var(--radius-1)] bg-paper shadow-[var(--shadow-lift)] transition-[translate,visibility] duration-[420ms] ease-[var(--ease-out)]", drawerOpen ? "visible translate-x-0" : "invisible translate-x-[calc(100%+1rem)]")}>
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="h-display text-xl">Your cart <span className="text-base text-muted">({cart.count})</span></h2>
          <button onClick={closeDrawer} aria-label="Close cart" className="grid size-10 place-items-center rounded-lg hover:bg-cream"><X className="size-5" /></button>
        </div>

        {cart.lines.length === 0 ? (
          <EmptyState icon={ShoppingBag} title="Your cart is empty" action={<Button to="/shop">Browse the bakery</Button>}>
            Fresh bread and pastries are just a click away.
          </EmptyState>
        ) : (
          <>
            {threshold > 0 && (
              <div className="border-b border-line bg-cream/50 px-5 py-3 text-sm">
                {remaining > 0 ? <p>Add <strong>{som(remaining)}</strong> more for free delivery</p> : <p className="font-medium text-emerald-700">Free delivery unlocked</p>}
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-cream-dark"><div className="h-full origin-left rounded-full bg-gold transition-transform duration-500" style={{ transform: `scaleX(${pct / 100})` }} /></div>
              </div>
            )}
            <ul className="flex-1 divide-y divide-line overflow-y-auto px-5">
              {cart.lines.map((l) => (
                <li key={l.productId} className="flex gap-4 py-4">
                  <Link to={`/product/${l.product.slug || l.productId}`} className="shrink-0">
                    <img src={imageUrl(l.product.image)} alt="" className="size-20 rounded-xl object-cover" />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex justify-between gap-2">
                      <Link to={`/product/${l.product.slug || l.productId}`} className="truncate font-medium hover:text-gold">{l.product.name}</Link>
                      <button onClick={(e) => collapse(e.currentTarget.closest("li"), () => cart.removeWithUndo(l.productId))} aria-label={`Remove ${l.product.name}`} className="text-muted hover:text-red-600"><Trash2 className="size-4" /></button>
                    </div>
                    <p className="text-sm text-muted">{som(l.product.price)}</p>
                    {l.unavailable ? (
                      <p className="mt-auto flex items-center gap-1 text-xs font-medium text-red-600"><AlertCircle className="size-3.5" /> No longer available</p>
                    ) : (
                      <div className="mt-auto flex items-center justify-between pt-2">
                        <QtyStepper size="sm" value={l.quantity} max={l.maxQty} onChange={(q) => cart.setQty(l.productId, q)} min={0} />
                        <span className="text-sm font-semibold">{som(l.product.price * l.quantity)}</span>
                      </div>
                    )}
                    {l.overStock && <p className="mt-1 text-xs text-amber-700">Only {l.maxQty} left, so the quantity will be adjusted</p>}
                  </div>
                </li>
              ))}
            </ul>
            <div className="border-t border-line px-5 py-4">
              <div className="mb-1 flex justify-between text-sm"><span className="text-muted">Subtotal</span><span className="font-semibold">{som(cart.estimatedSubtotal)}</span></div>
              <p className="mb-4 text-xs text-muted">Delivery and discounts are calculated at checkout.</p>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="soft" to="/cart">View cart</Button>
                <Button to="/checkout">Checkout</Button>
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  )
}
