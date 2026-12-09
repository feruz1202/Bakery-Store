import { Link } from "react-router-dom"
import { Heart, Plus, Check } from "lucide-react"
import { useCart } from "../context/CartContext"
import { useToast } from "../context/ToastContext"
import { useWishlist } from "../hooks/queries"
import { imageUrl } from "../lib/api"
import { cn } from "../lib/format"
import { Badge, Price, Skeleton, Stars } from "./ui"

export function ProductCardSkeleton() {
  return (
    <div className="p-card !bg-paper-2">
      <Skeleton className="aspect-square rounded-[10px] sm:aspect-[4/5]" />
      <div className="space-y-2 px-1"><Skeleton className="h-5 w-2/3" /><Skeleton className="h-9 w-full" /></div>
    </div>
  )
}

export default function ProductCard({ product }) {
  const cart = useCart()
  const toast = useToast()
  const wish = useWishlist()
  const inCart = cart.quantityOf(product._id)
  const soldOut = !product.available
  const low = !soldOut && product.stock <= (product.lowStockThreshold ?? 5)
  const href = `/product/${product.slug || product._id}`

  const add = () => {
    if (inCart >= product.stock) return toast.info(`Only ${product.stock} available`)
    cart.add(product)
    toast.success(`${product.name} added to cart`, { action: { label: "View cart", onClick: cart.openDrawer } })
  }

  // the template's coloured card: photo, pill badges, heavy name, price, round add button
  return (
    <article className="p-card" data-flip={product._id}>
      <div className="relative">
        <Link to={href} className="p-card__photo block" tabIndex={-1} aria-hidden="true">
          <img src={imageUrl(product.image)} alt={product.name} loading="lazy" className={cn(soldOut && "opacity-60 grayscale-[40%]")} />
        </Link>
        <div className="absolute left-2 top-2 flex flex-col items-start gap-1">
          {soldOut ? <Badge tone="dark">Sold out</Badge> : product.badge && <Badge tone="dark">{product.badge}</Badge>}
          {product.dietary?.vegan && <Badge tone="blue">Vegan</Badge>}
        </div>
        <button
          onClick={() => wish.toggle(product._id)}
          aria-label={wish.has(product._id) ? "Remove from wishlist" : "Save to wishlist"}
          aria-pressed={wish.has(product._id)}
          className="absolute right-2 top-2 grid size-9 place-items-center rounded-full border-2 border-cocoa bg-white transition-colors hover:bg-pink-pale"
        >
          <Heart key={wish.has(product._id) ? "on" : "off"} className={cn("size-4", wish.has(product._id) ? "fill-magenta text-magenta animate-pop" : "text-cocoa")} strokeWidth={2} />
        </button>
      </div>
      {/* Phones show two cards a row: name, price and add only; category and description from sm up */}
      <div className="flex flex-1 flex-col px-1">
        <p className="hidden font-hand text-sm capitalize text-violet sm:block">{product.category}</p>
        <Link to={href} className="line-clamp-2 font-display text-[17px] font-extrabold leading-[1.05] tracking-[-0.02em] sm:text-[22px]">{product.name}</Link>
        {product.ratingCount > 0 && (
          <div className="mt-1 flex items-center gap-1.5 text-xs"><Stars value={product.ratingAvg} size="size-3.5" />({product.ratingCount})</div>
        )}
        <p className="mt-1.5 hidden line-clamp-2 text-sm text-ink-2 sm:block">{product.description}</p>
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <div className="min-w-0">
            <Price value={product.price} compareAt={product.compareAtPrice} className="flex-wrap gap-x-2 gap-y-0 text-[15px] sm:text-lg" />
            {low && <p className="font-display text-xs font-bold text-wine">Only {product.stock} left</p>}
          </div>
          <button
            onClick={add}
            disabled={soldOut}
            aria-label={`Add ${product.name} to cart`}
            className={cn(
              "flex size-10 shrink-0 items-center justify-center gap-1.5 rounded-full font-display text-sm font-bold sm:h-11 sm:w-auto sm:px-4 transition-[background-color,transform] active:scale-95 disabled:opacity-40",
              inCart ? "bg-white text-cocoa ring-2 ring-cocoa" : "bg-cocoa text-white hover:bg-magenta"
            )}
          >
            {/* icon morph: the plus turns into a tick once it's in the cart */}
            <span className={cn("relative size-4", inCart && "max-sm:hidden")} aria-hidden="true">
              <Plus className={cn("absolute inset-0 size-4 transition-[rotate,scale,opacity] duration-300 ease-[var(--ease-spring)]", inCart && "rotate-90 scale-50 opacity-0")} />
              <Check className={cn("absolute inset-0 size-4 transition-[rotate,scale,opacity] duration-300 ease-[var(--ease-spring)]", !inCart && "-rotate-90 scale-50 opacity-0")} />
            </span>
            {inCart ? <span className="tabular-nums">{inCart}</span> : <span className="hidden sm:inline">Add</span>}
          </button>
        </div>
      </div>
    </article>
  )
}
