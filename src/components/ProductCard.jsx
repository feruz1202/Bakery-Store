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
    <div className="card overflow-hidden">
      <Skeleton className="aspect-[4/3] rounded-none" />
      <div className="space-y-2 p-4"><Skeleton className="h-4 w-2/3" /><Skeleton className="h-3 w-full" /><Skeleton className="h-9 w-full" /></div>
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

  return (
    <article className="group card flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg">
      <div className="relative">
        <Link to={href} className="block aspect-[4/3] overflow-hidden bg-cream">
          <img src={imageUrl(product.image)} alt={product.name} loading="lazy" className={cn("size-full object-cover transition duration-500 group-hover:scale-105", soldOut && "opacity-60 grayscale-[40%]")} />
        </Link>
        <div className="absolute left-3 top-3 flex flex-col items-start gap-1">
          {soldOut ? <Badge tone="gray">Sold out</Badge> : product.badge && <Badge tone="gold" className="bg-white/90 backdrop-blur">{product.badge}</Badge>}
          {product.dietary?.vegan && <Badge tone="green" className="bg-white/90">Vegan</Badge>}
        </div>
        <button
          onClick={() => wish.toggle(product._id)}
          aria-label={wish.has(product._id) ? "Remove from wishlist" : "Save to wishlist"}
          aria-pressed={wish.has(product._id)}
          className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-white/90 shadow-sm backdrop-blur transition hover:scale-110"
        >
          <Heart className={cn("size-4", wish.has(product._id) ? "fill-red-500 text-red-500" : "text-cocoa")} />
        </button>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <p className="text-xs font-medium uppercase tracking-wider text-muted">{product.category}</p>
        <Link to={href} className="mt-1 font-display text-lg leading-snug hover:text-gold">{product.name}</Link>
        {product.ratingCount > 0 && (
          <div className="mt-1 flex items-center gap-1.5 text-xs text-muted"><Stars value={product.ratingAvg} size="size-3.5" />({product.ratingCount})</div>
        )}
        <p className="mt-1.5 line-clamp-2 text-sm text-muted">{product.description}</p>
        <div className="mt-auto flex items-end justify-between gap-2 pt-4">
          <div>
            <Price value={product.price} compareAt={product.compareAtPrice} />
            {low && <p className="text-xs font-medium text-amber-700">Only {product.stock} left</p>}
          </div>
          <button
            onClick={add}
            disabled={soldOut}
            aria-label={`Add ${product.name} to cart`}
            className={cn(
              "flex h-10 shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-sm font-semibold transition active:scale-95 disabled:opacity-40",
              inCart ? "bg-honey/30 text-cocoa hover:bg-honey/50" : "bg-cocoa text-white hover:bg-cocoa-500"
            )}
          >
            {inCart ? <><Check className="size-4" />{inCart}</> : <><Plus className="size-4" />Add</>}
          </button>
        </div>
      </div>
    </article>
  )
}
