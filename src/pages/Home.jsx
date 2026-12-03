import { Link } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import { ArrowRight } from "lucide-react"
import { api, imageUrl } from "../lib/api"
import { useCategories, useDocumentTitle, useSettings } from "../hooks/queries"
import { som } from "../lib/format"
import ProductCard, { ProductCardSkeleton } from "../components/ProductCard"
import OrderTicket from "../components/OrderTicket"
import HowItsMade from "../components/HowItsMade"
import { Button, ErrorState, Skeleton } from "../components/ui"

const CATEGORY_IMAGES = { bread: "/sourdough.jpg", pastry: "/crossaint.jpg", cake: "/berry-cake.jpg", cookie: "/pie.jpg", drink: "/lime-mojito.jpg" }

/** Admin text written in capitals reads as shouting in the new system: show it in sentence case. */
const sentence = (t = "") => (t && t === t.toUpperCase() ? t.charAt(0) + t.slice(1).toLowerCase() : t)
const hourLabel = (h) => `${String(h).padStart(2, "0")}:00`

function HeroTicket({ s }) {
  if (!s) return null
  const cutoff = s.sameDayCutoffHour ?? 18
  const today = s.storeHour == null || s.storeHour < cutoff
  const rows = [
    ["Order by", `${hourLabel(cutoff)} for today`],
    ["Delivery", som(s.deliveryFee)],
    ...(s.freeDeliveryThreshold > 0 ? [["Free over", som(s.freeDeliveryThreshold)]] : []),
    ...(s.pickupEnabled ? [["Pickup", "Free, at the bakery"]] : []),
  ]
  return (
    <OrderTicket
      title={today ? "Order now, eat it today" : "Order now for tomorrow"}
      stamp={today ? "Today" : "Tomorrow"}
      rows={rows}
      code={`FC ${(s.storeToday || "").replace(/-/g, " ")}`}
    />
  )
}

function SectionHead({ title, sub, action }) {
  return (
    <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 className="h-display max-w-[20ch] text-section">{title}</h2>
        {sub && <p className="mt-3 max-w-lg text-lead text-muted">{sub}</p>}
      </div>
      {action}
    </div>
  )
}

export default function Home() {
  useDocumentTitle()
  const { data: s } = useSettings()
  const cats = useCategories()
  const featured = useQuery({
    queryKey: ["products", "featured"],
    queryFn: () => api("/products", { params: { featured: true, limit: 8 } }),
  })
  const popular = useQuery({
    queryKey: ["products", "popular"],
    queryFn: () => api("/products", { params: { sort: "popular", limit: 4, inStock: true } }),
  })
  const hero = s?.content?.hero
  const home = s?.content?.home || {}
  const about = s?.content?.about || {}
  const all = featured.data?.items?.length ? featured.data.items : popular.data?.items || []
  // a full row or two, never one card alone on the last row
  const featuredItems = all.slice(0, all.length >= 8 ? 8 : 4)
  const headline = hero ? [hero.title, hero.highlight, hero.titleEnd].filter(Boolean).join(" ") : ""

  return (
    <>
      {/* HERO · Ledge: the photograph is the field, the head rests on a paper plate at its base */}
      <section className="relative flex flex-col bg-cocoa lg:h-[calc(100svh-6.25rem)] lg:min-h-[40rem]">
        <div className="relative h-80 overflow-hidden sm:h-[26rem] lg:h-auto lg:min-h-60 lg:flex-1">
          {hero ? (
            <img src={imageUrl(hero.image)} alt="Fresh pastries on the bakery counter" fetchPriority="high" className="absolute inset-0 size-full object-cover" />
          ) : <Skeleton className="absolute inset-0 rounded-none" />}
          {hero?.badge && (
            <p className="stock absolute left-4 top-4 rounded-full px-3.5 py-1.5 text-sm font-medium sm:left-8 sm:top-6">{sentence(hero.badge)}</p>
          )}
        </div>
        <div className="relative bg-paper">
          <div className="container-page grid gap-8 pb-8 pt-7 lg:grid-cols-12 lg:items-end lg:pb-10 lg:pt-8">
            {!hero ? (
              <div className="space-y-4 lg:col-span-7"><Skeleton className="h-24 w-full" /><Skeleton className="h-6 w-3/4" /><Skeleton className="h-12 w-56" /></div>
            ) : (
              <div className="lg:col-span-7">
                <h1 className="h-display max-w-[22ch] text-[clamp(2.4rem,3.2vw+1rem,4.25rem)] leading-[1.02]">{headline}</h1>
                {hero.subtitle && <p className="mt-4 max-w-xl text-lead text-muted">{hero.subtitle}</p>}
                <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
                  {hero.primaryCta && <Button size="lg" to="/shop">{hero.primaryCta} <ArrowRight className="size-4" aria-hidden="true" /></Button>}
                  {hero.secondaryCta && <Link to="/about" className="link text-base">{hero.secondaryCta}</Link>}
                </div>
              </div>
            )}
            <div className="hidden justify-end lg:col-span-5 lg:flex">
              <div className="-mt-40 rotate-[1.5deg] [--ticket-ground:var(--color-paper)]">
                <HeroTicket s={s} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* THE RANGE · an offer of what is out of the oven */}
      <section className="container-page py-20 sm:py-28">
        <SectionHead
          title={home.featuredTitle || "Fresh from the oven"}
          sub={home.featuredSubtitle}
          action={<Link to="/shop" className="link inline-flex items-center gap-1.5">See the whole shop</Link>}
        />
        {featured.isError ? (
          <ErrorState error={featured.error} onRetry={featured.refetch} />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {featured.isLoading ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />) : featuredItems.map((p) => <ProductCard key={p._id} product={p} />)}
          </div>
        )}
      </section>

      {/* CATEGORIES · a rail of photographs, the next one cut by the edge */}
      <section className="pb-20 sm:pb-28" aria-labelledby="cats-title">
        <div className="container-page">
          <h2 id="cats-title" className="h-display mb-8 text-section">{home.categoriesTitle || "Shop by category"}</h2>
        </div>
        <div className="scrollbar-none flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-2 sm:scroll-px-6 sm:px-6 lg:scroll-px-[max(2rem,calc((100vw-80rem)/2+2rem))] lg:px-[max(2rem,calc((100vw-80rem)/2+2rem))]" tabIndex={0} aria-label="Categories, scroll sideways">
          {(cats.data || Array.from({ length: 5 })).map((c, i) =>
            c ? (
              <Link key={c._id} to={`/shop?category=${c.slug}`} className="group relative aspect-[3/4] w-60 shrink-0 snap-start overflow-hidden rounded-3xl bg-cream sm:w-72">
                <img src={imageUrl(c.image || CATEGORY_IMAGES[c.slug])} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
                <div className="stock absolute inset-x-3 bottom-3 flex items-baseline justify-between rounded-2xl px-4 py-3 transition-transform duration-300 group-hover:-translate-y-1">
                  <span className="font-display text-xl font-medium">{c.name}</span>
                  <span className="text-sm text-muted tabular-nums">{c.productCount} {c.productCount === 1 ? "item" : "items"}</span>
                </div>
              </Link>
            ) : (
              <div key={i} className="aspect-[3/4] w-60 shrink-0 rounded-3xl bg-cream sm:w-72" />
            )
          )}
        </div>
      </section>

      {/* HOW IT IS MADE · pinned: the Hairline rack held while the promises scroll past */}
      <HowItsMade title={home.promiseTitle} subtitle={home.promiseSubtitle} promises={home.promises} settings={s} />

      {/* THE THING, CLOSE · one photograph, full bleed, captioned with the owner's own line */}
      {about.image && (
        <section className="relative h-[70vh] min-h-96 overflow-hidden">
          <img src={imageUrl(about.image)} alt="Inside the Farine & Co. bakery" loading="lazy" className="absolute inset-0 size-full object-cover" />
          {about.quote && (
            <figure className="stock absolute bottom-6 left-4 right-4 max-w-md rounded-2xl p-6 sm:bottom-10 sm:left-10 sm:right-auto">
              <blockquote className="font-display text-xl leading-snug">“{about.quote}”</blockquote>
              <figcaption className="mt-3 text-sm text-muted"><Link to="/about" className="link">{about.storyTitle || "Our story"}</Link></figcaption>
            </figure>
          )}
        </section>
      )}

      {/* WHAT PEOPLE SAY · the owner's quotes, as cards pinned to the desk */}
      {home.showTestimonials && home.testimonials?.length > 0 && (
        <section className="bg-desk py-20 sm:py-28">
          <div className="container-page">
            <h2 className="h-display max-w-[18ch] text-section">{home.testimonialsTitle}</h2>
            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {home.testimonials.map((t, i) => (
                <figure key={i} className={`stock rounded-2xl p-7 ${["md:-rotate-1", "md:rotate-[0.6deg] md:mt-8", "md:-rotate-[0.4deg] md:mt-3"][i % 3]}`}>
                  <blockquote className="text-lg leading-relaxed text-cocoa-700">“{t.text}”</blockquote>
                  <figcaption className="mt-5 text-sm"><span className="font-semibold">{t.name}</span>{t.where && <span className="text-muted">, {t.where}</span>}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* THE CLOSE · delivery and the guarantee as plain facts, then the offer again */}
      {s && (
        <section className="bg-cocoa py-20 text-white sm:py-24">
          <div className="container-page grid gap-12 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <h2 className="font-display text-section font-medium text-white">Delivery and pickup</h2>
              <dl className="mt-10 grid gap-x-10 gap-y-6 sm:grid-cols-2">
                {[
                  ["Same day", `Order before ${hourLabel(s.sameDayCutoffHour ?? 18)} and it arrives today`],
                  ["Delivery", s.freeDeliveryThreshold > 0 ? `${som(s.deliveryFee)}, free over ${som(s.freeDeliveryThreshold)}` : som(s.deliveryFee)],
                  ["Time windows", (s.deliverySlots || []).join(", ")],
                  ["Plan ahead", `Up to ${s.maxDaysAhead ?? 14} days`],
                  ...(s.pickupEnabled ? [["Pickup", s.address]] : []),
                  ["Open", s.openingHours],
                ].map(([k, v]) => (
                  <div key={k} className="border-t border-white/15 pt-4">
                    <dt className="text-sm text-honey">{k}</dt>
                    <dd className="mt-1 text-lg text-white/90">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="lg:col-span-5 lg:justify-self-end">
              {hero?.stats?.length > 0 && (
                <dl className="mb-8 flex gap-10">
                  {hero.stats.map((st, i) => (
                    <div key={i}><dt className="text-sm text-white/60">{st.label}</dt><dd className="font-display text-3xl font-medium tabular-nums text-white">{st.value}</dd></div>
                  ))}
                </dl>
              )}
              <Button size="lg" variant="gold" to="/shop">{hero?.primaryCta || "Shop now"} <ArrowRight className="size-4" aria-hidden="true" /></Button>
            </div>
          </div>
        </section>
      )}
    </>
  )
}
