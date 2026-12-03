import { useState } from "react"
import { Link, useParams } from "react-router-dom"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ChevronRight, Heart, Minus, Plus, ShoppingBag, Truck, Leaf, WheatOff, ShieldCheck, BadgeCheck, MessageSquare } from "lucide-react"
import { api, imageUrl } from "../lib/api"
import { useAuth } from "../context/AuthContext"
import { useCart } from "../context/CartContext"
import { useToast } from "../context/ToastContext"
import { useDocumentTitle, useSettings, useWishlist } from "../hooks/queries"
import { cn, date, som } from "../lib/format"
import ProductCard from "../components/ProductCard"
import { Badge, Button, EmptyState, ErrorState, Pagination, Price, Skeleton, Stars, Textarea } from "../components/ui"

function Reviews({ product }) {
  const { user } = useAuth()
  const toast = useToast()
  const qc = useQueryClient()
  const [page, setPage] = useState(1)
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState("")
  const [editing, setEditing] = useState(false)

  const list = useQuery({
    queryKey: ["reviews", product._id, page],
    queryFn: () => api(`/products/${product._id}/reviews`, { params: { page } }),
  })
  const mine = useQuery({
    queryKey: ["reviews", product._id, "mine"],
    queryFn: () => api(`/products/${product._id}/reviews/mine`),
    enabled: Boolean(user),
  })
  const submit = useMutation({
    mutationFn: () => api(`/products/${product._id}/reviews`, { method: "POST", body: { rating, comment } }),
    onSuccess: () => {
      toast.success("Thanks for your review")
      setEditing(false)
      qc.invalidateQueries({ queryKey: ["reviews", product._id] })
      qc.invalidateQueries({ queryKey: ["product"] })
    },
    onError: (e) => toast.error(e.message),
  })

  const total = list.data?.meta?.total || 0
  const my = mine.data?.review
  const showForm = user && (!my || editing)

  return (
    <section className="mt-16 border-t border-line pt-12" id="reviews">
      <div className="grid gap-10 lg:grid-cols-[320px_1fr]">
        <div>
          <h2 className="h-display text-2xl">Customer reviews</h2>
          <div className="mt-4 flex items-center gap-3">
            <span className="font-display text-5xl">{product.ratingAvg?.toFixed(1) || "–"}</span>
            <div><Stars value={product.ratingAvg} /><p className="mt-1 text-sm text-muted">{product.ratingCount} review{product.ratingCount === 1 ? "" : "s"}</p></div>
          </div>
          <div className="mt-5 space-y-1.5">
            {(list.data?.distribution || []).map((d) => (
              <div key={d.rating} className="flex items-center gap-2 text-sm">
                <span className="w-3 text-muted">{d.rating}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-cream"><div className="h-full rounded-full bg-gold" style={{ width: `${total ? (d.count / product.ratingCount) * 100 : 0}%` }} /></div>
                <span className="w-6 text-right text-xs text-muted">{d.count}</span>
              </div>
            ))}
          </div>

          <div className="mt-8">
            {!user ? (
              <p className="text-sm text-muted"><Link to={`/login?next=/product/${product.slug}`} className="link">Log in</Link> to write a review.</p>
            ) : showForm ? (
              <form onSubmit={(e) => { e.preventDefault(); if (!rating) return toast.error("Please choose a rating"); submit.mutate() }} className="card space-y-4 p-5">
                <p className="font-medium">{my ? "Edit your review" : "Write a review"}</p>
                <Stars value={rating} onChange={setRating} size="size-7" />
                <Textarea value={comment} onChange={(e) => setComment(e.target.value)} placeholder="What did you think?" maxLength={1000} rows={3} />
                <div className="flex gap-2">
                  <Button type="submit" loading={submit.isPending}>Submit</Button>
                  {editing && <Button type="button" variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>}
                </div>
              </form>
            ) : (
              <div className="card p-5 text-sm">
                <p className="font-medium">You rated this {my.rating}/5</p>
                <button className="link mt-2" onClick={() => { setRating(my.rating); setComment(my.comment || ""); setEditing(true) }}>Edit review</button>
              </div>
            )}
          </div>
        </div>

        <div>
          {list.isLoading ? (
            <div className="space-y-4">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-24" />)}</div>
          ) : !list.data?.items.length ? (
            <EmptyState icon={MessageSquare} title="No reviews yet">Be the first to tell others what you think.</EmptyState>
          ) : (
            <ul className="divide-y divide-line">
              {list.data.items.map((r) => (
                <li key={r._id} className="py-5 first:pt-0">
                  <div className="flex items-center gap-3">
                    <span className="grid size-9 place-items-center rounded-full bg-cream text-sm font-bold">{r.name?.[0]}</span>
                    <div>
                      <p className="flex items-center gap-2 text-sm font-semibold">{r.name}{r.verifiedPurchase && <span className="inline-flex items-center gap-0.5 text-xs font-medium text-emerald-700"><BadgeCheck className="size-3.5" />Verified buyer</span>}</p>
                      <div className="flex items-center gap-2"><Stars value={r.rating} size="size-3.5" /><span className="text-xs text-muted">{date(r.createdAt)}</span></div>
                    </div>
                  </div>
                  {r.comment && <p className="mt-3 text-sm leading-relaxed text-cocoa/90">{r.comment}</p>}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-6"><Pagination page={page} pages={list.data?.meta?.pages} onChange={setPage} /></div>
        </div>
      </div>
    </section>
  )
}

export default function ProductDetail() {
  const { slug } = useParams()
  const cart = useCart()
  const toast = useToast()
  const wish = useWishlist()
  const { data: settings } = useSettings()
  const [qty, setQty] = useState(1)
  const [activeImg, setActiveImg] = useState(0)

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["product", slug],
    queryFn: () => api(`/products/${slug}`),
  })
  const p = data?.product
  useDocumentTitle(p?.name)

  if (isLoading) {
    return (
      <div className="container-page grid gap-10 py-10 md:grid-cols-2">
        <Skeleton className="aspect-square" />
        <div className="space-y-4"><Skeleton className="h-10 w-2/3" /><Skeleton className="h-6 w-1/3" /><Skeleton className="h-28" /><Skeleton className="h-12 w-1/2" /></div>
      </div>
    )
  }
  if (isError) {
    return error.status === 404 ? (
      <EmptyState icon={ShoppingBag} title="Product not found" action={<Button to="/shop">Back to shop</Button>}>It may have been removed or renamed.</EmptyState>
    ) : (
      <ErrorState error={error} onRetry={refetch} />
    )
  }

  const images = [p.image, ...(p.images || [])].filter(Boolean)
  const inCart = cart.quantityOf(p._id)
  const maxAdd = Math.max(0, Math.min(50, p.stock) - inCart)
  const soldOut = !p.available

  const add = () => {
    if (maxAdd <= 0) return toast.info(`You already have all ${p.stock} available in your cart`)
    cart.add(p, Math.min(qty, maxAdd))
    toast.success(`${Math.min(qty, maxAdd)} × ${p.name} added`, { action: { label: "View cart", onClick: cart.openDrawer } })
    setQty(1)
  }

  const dietary = [
    p.dietary?.vegan && { icon: Leaf, label: "Vegan" },
    p.dietary?.glutenFree && { icon: WheatOff, label: "Gluten-free" },
    p.dietary?.nutFree && { icon: ShieldCheck, label: "Nut-free" },
  ].filter(Boolean)

  return (
    <div className="container-page py-8">
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-1 text-sm text-muted">
        <Link to="/shop" className="hover:text-gold">Shop</Link><ChevronRight className="size-3.5" />
        <Link to={`/shop?category=${p.category}`} className="capitalize hover:text-gold">{p.category}</Link><ChevronRight className="size-3.5" />
        <span className="truncate text-cocoa">{p.name}</span>
      </nav>

      <div className="grid gap-10 md:grid-cols-2 lg:gap-16">
        <div>
          <div className="relative aspect-square overflow-hidden rounded-3xl bg-cream">
            <img src={imageUrl(images[activeImg])} alt={p.name} className="size-full object-cover" />
            {p.badge && !soldOut && <Badge tone="gold" className="absolute left-4 top-4 bg-white/90 text-sm">{p.badge}</Badge>}
            {soldOut && <Badge tone="gray" className="absolute left-4 top-4 text-sm">Sold out</Badge>}
          </div>
          {images.length > 1 && (
            <div className="mt-3 flex gap-3">
              {images.map((src, i) => (
                <button key={src + i} onClick={() => setActiveImg(i)} aria-label={`Image ${i + 1}`} className={cn("size-20 overflow-hidden rounded-xl border-2", i === activeImg ? "border-gold" : "border-transparent opacity-70 hover:opacity-100")}>
                  <img src={imageUrl(src)} alt="" className="size-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <p className="text-sm capitalize text-muted">{p.category}</p>
          <h1 className="h-display mt-2 text-4xl leading-tight">{p.name}</h1>
          {p.ratingCount > 0 && (
            <a href="#reviews" className="mt-3 flex items-center gap-2 text-sm text-muted hover:text-cocoa"><Stars value={p.ratingAvg} />{p.ratingAvg.toFixed(1)} · {p.ratingCount} reviews</a>
          )}
          <Price value={p.price} compareAt={p.compareAtPrice} className="mt-5 text-3xl" />
          {p.weight && <p className="mt-1 text-sm text-muted">{p.weight}</p>}
          <p className="mt-6 leading-relaxed text-cocoa/85">{p.description}</p>

          {dietary.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {dietary.map(({ icon: Icon, label }) => <span key={label} className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800"><Icon className="size-3.5" />{label}</span>)}
            </div>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-3">
            {!soldOut && (
              <div className="inline-flex h-12 items-center rounded-xl border border-line bg-white">
                <button aria-label="Decrease" onClick={() => setQty((q) => Math.max(1, q - 1))} className="grid h-full w-11 place-items-center hover:bg-cream disabled:opacity-40" disabled={qty <= 1}><Minus className="size-4" /></button>
                <span className="w-8 text-center font-semibold tabular-nums">{qty}</span>
                <button aria-label="Increase" onClick={() => setQty((q) => Math.min(Math.max(1, maxAdd), q + 1))} className="grid h-full w-11 place-items-center hover:bg-cream disabled:opacity-40" disabled={qty >= maxAdd}><Plus className="size-4" /></button>
              </div>
            )}
            <Button size="lg" className="flex-1 sm:flex-none sm:min-w-52" onClick={add} disabled={soldOut || maxAdd <= 0}>
              <ShoppingBag className="size-5" />{soldOut ? "Sold out" : maxAdd <= 0 ? "Max in cart" : `Add to cart · ${som(p.price * qty)}`}
            </Button>
            <Button size="lg" variant="soft" aria-label="Save to wishlist" aria-pressed={wish.has(p._id)} onClick={() => wish.toggle(p._id)} className="px-4">
              <Heart className={cn("size-5", wish.has(p._id) && "fill-red-500 text-red-500")} />
            </Button>
          </div>
          {!soldOut && p.stock <= (p.lowStockThreshold ?? 5) && <p className="mt-3 text-sm font-medium text-amber-700">Only {p.stock} left today</p>}
          {inCart > 0 && <p className="mt-3 text-sm text-muted">{inCart} already in your cart</p>}

          <div className="mt-8 flex items-start gap-3 rounded-2xl bg-cream/60 p-4 text-sm">
            <Truck className="mt-0.5 size-5 shrink-0 text-gold" />
            <p>
              Delivery {som(settings?.deliveryFee)} · <strong>free over {som(settings?.freeDeliveryThreshold)}</strong>. Order before {settings?.sameDayCutoffHour ?? 18}:00 for same-day delivery{settings?.pickupEnabled && ", or pick up in store"}.
            </p>
          </div>

          <div className="mt-8 divide-y divide-line border-y border-line">
            {p.ingredients?.length > 0 && (
              <details className="group py-4" open>
                <summary className="cursor-pointer list-none font-semibold">Ingredients</summary>
                <p className="mt-2 text-sm text-muted">{p.ingredients.join(", ")}</p>
              </details>
            )}
            {p.allergens?.length > 0 && (
              <details className="py-4">
                <summary className="cursor-pointer list-none font-semibold">Allergens</summary>
                <p className="mt-2 text-sm text-muted">Contains: {p.allergens.join(", ")}. Made in a kitchen that handles nuts, sesame, dairy and eggs.</p>
              </details>
            )}
            <details className="py-4">
              <summary className="cursor-pointer list-none font-semibold">Storage & freshness</summary>
              <p className="mt-2 text-sm text-muted">Best enjoyed on the day of baking. Store bread in a paper bag or bread box; refresh in a hot oven for 5 minutes. Cakes keep 2–3 days refrigerated.</p>
            </details>
          </div>
        </div>
      </div>

      <Reviews product={p} />

      {data.related?.length > 0 && (
        <section className="mt-16 border-t border-line pt-12">
          <h2 className="h-display mb-6 text-2xl">You might also like</h2>
          <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">{data.related.map((r) => <ProductCard key={r._id} product={r} />)}</div>
        </section>
      )}
    </div>
  )
}
