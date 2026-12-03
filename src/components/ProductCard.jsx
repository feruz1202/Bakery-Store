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
      <div className="space-y-2 p-3 sm:p-4"><Skeleton className="h-4 w-2/3" /><Skeleton className="h-3 w-full" /><Skeleton className="h-9 w-full" /></div>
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
    <article className="group card flex flex-col overflow-hidden transition-[box-shadow,border-color] duration-300 hover:border-cream-dark hover:shadow-lift">
      <div className="relative">
        <Link to={href} className="m-1.5 mb-0 block aspect-square overflow-hidden rounded-xl bg-cream sm:m-2 sm:mb-0 sm:aspect-[4/3]" tabIndex={-1} aria-hidden="true">
          <img src={imageUrl(product.image)} alt={product.name} loading="lazy" className={cn("size-full object-cover", soldOut && "opacity-60 grayscale-[40%]")} />
        </Link>
        <div className="absolute left-3 top-3 flex flex-col items-start gap-1 sm:left-4 sm:top-4">
          {soldOut ? <Badge tone="gray">Sold out</Badge> : product.badge && <Badge tone="gold" className="bg-white">{product.badge}</Badge>}
          {product.dietary?.vegan && <Badge tone="green" className="bg-white">Vegan</Badge>}
        </div>
        <button
          onClick={() => wish.toggle(product._id)}
          aria-label={wish.has(product._id) ? "Remove from wishlist" : "Save to wishlist"}
          aria-pressed={wish.has(product._id)}
          className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-white shadow-sm transition-colors hover:bg-cream sm:right-4 sm:top-4"
        >
          <Heart className={cn("size-4", wish.has(product._id) ? "fill-gold text-gold" : "text-cocoa")} strokeWidth={1.75} />
        </button>
      </div>
      {/* Phones show two cards a row: name, price and add only; category and description from sm up */}
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <p className="hidden text-sm capitalize text-muted sm:block">{product.category}</p>
        <Link to={href} className="line-clamp-2 font-display text-base font-medium leading-snug transition-colors hover:text-gold sm:mt-0.5 sm:text-xl">{product.name}</Link>
        {product.ratingCount > 0 && (
          <div className="mt-1 flex items-center gap-1.5 text-xs text-muted"><Stars value={product.ratingAvg} size="size-3.5" />({product.ratingCount})</div>
        )}
        <p className="mt-1.5 hidden line-clamp-2 text-sm text-muted sm:block">{product.description}</p>
        <div className="mt-auto flex items-end justify-between gap-2 pt-3 sm:pt-4">
          <div className="min-w-0">
            <Price value={product.price} compareAt={product.compareAtPrice} className="flex-wrap gap-x-2 gap-y-0 text-sm sm:text-base" />
            {low && <p className="text-xs font-medium text-amber-700">Only {product.stock} left</p>}
          </div>
          <button
            onClick={add}
            disabled={soldOut}
            aria-label={`Add ${product.name} to cart`}
            className={cn(
              "flex size-10 shrink-0 items-center justify-center gap-1.5 rounded-full text-sm font-semibold sm:h-11 sm:w-auto sm:px-4 transition-[background-color,transform] active:scale-95 disabled:opacity-40",
              inCart ? "bg-honey text-cocoa hover:bg-crumb" : "bg-cocoa text-white hover:bg-cocoa-700"
            )}
          >
            {inCart ? <><Check className="hidden size-4 sm:block" />{inCart}</> : <><Plus className="size-4" /><span className="hidden sm:inline">Add</span></>}
          </button>
        </div>
      </div>
    </article>
  )
}
