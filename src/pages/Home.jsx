import { Link } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import { ArrowRight, Truck, Star } from "lucide-react"
import { contentIcon, fillText } from "../lib/contentIcons"
import { api, imageUrl } from "../lib/api"
import { useCategories, useDocumentTitle, useSettings } from "../hooks/queries"
import { som } from "../lib/format"
import ProductCard, { ProductCardSkeleton } from "../components/ProductCard"
import NewsletterForm from "../components/NewsletterForm"
import { Button, ErrorState, Skeleton } from "../components/ui"

const CATEGORY_IMAGES = { bread: "/sourdough.jpg", pastry: "/crossaint.jpg", cake: "/berry-cake.jpg", cookie: "/pie.jpg", drink: "/lime-mojito.jpg" }

function SectionHeading({ eyebrow, title, sub, action }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="h-display mt-2 text-3xl sm:text-4xl">{title}</h2>
        {sub && <p className="mt-2 text-muted">{sub}</p>}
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
  const featuredItems = featured.data?.items?.length ? featured.data.items : popular.data?.items || []

  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden bg-cream">
        <div className="container-page grid items-center gap-10 py-14 md:grid-cols-2 md:py-20 lg:py-24">
          {!hero ? (
            <div className="space-y-5"><Skeleton className="h-7 w-40" /><Skeleton className="h-36 w-full" /><Skeleton className="h-20 w-4/5" /><Skeleton className="h-12 w-60" /></div>
          ) : (
            <div className="animate-fade-in">
              {hero.badge && <span className="inline-block rounded-full bg-honey px-3 py-1.5 text-xs font-semibold tracking-wider">{hero.badge}</span>}
              <h1 className="h-display mt-5 text-5xl leading-[1.08] sm:text-6xl">
                {hero.title} {hero.highlight && <em className="font-semibold not-italic text-gold">{hero.highlight}</em>} {hero.titleEnd}
              </h1>
              {hero.subtitle && <p className="mt-5 max-w-lg text-lg leading-relaxed text-muted">{hero.subtitle}</p>}
              <div className="mt-8 flex flex-wrap gap-3">
                {hero.primaryCta && <Button size="lg" to="/shop">{hero.primaryCta} <ArrowRight className="size-4" /></Button>}
                {hero.secondaryCta && <Button size="lg" variant="outline" to="/about">{hero.secondaryCta}</Button>}
              </div>
              {hero.stats?.length > 0 && (
                <dl className="mt-10 grid max-w-md grid-cols-3 gap-4 border-t border-cream-dark pt-6" style={{ gridTemplateColumns: `repeat(${hero.stats.length}, minmax(0, 1fr))` }}>
                  {hero.stats.map((st, i) => (
                    <div key={i}><dt className="text-xs text-muted">{st.label}</dt><dd className="flex items-center gap-1 font-display text-2xl">{st.value.replace("★", "")}{st.value.includes("★") && <Star className="size-4 fill-gold text-gold" />}</dd></div>
                  ))}
                </dl>
              )}
            </div>
          )}
          <div className="relative">
            {hero ? (
              <img src={imageUrl(hero.image)} alt="" fetchPriority="high" className="aspect-[4/3] w-full rounded-3xl object-cover shadow-2xl md:aspect-[4/5] lg:aspect-[4/3]" />
            ) : <Skeleton className="aspect-[4/3] w-full rounded-3xl" />}
            {s?.freeDeliveryThreshold > 0 && (
              <div className="absolute -bottom-5 left-5 flex items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-xl sm:left-8">
                <span className="grid size-10 place-items-center rounded-full bg-honey/30"><Truck className="size-5" /></span>
                <div className="text-sm"><p className="font-semibold">Free delivery</p><p className="text-muted">on orders over {som(s.freeDeliveryThreshold)}</p></div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="container-page py-16">
        <SectionHeading eyebrow="Browse" title={home.categoriesTitle || "Shop by category"} />
        <div className="scrollbar-none -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-5">
          {(cats.data || Array.from({ length: 5 })).map((c, i) =>
            c ? (
              <Link key={c._id} to={`/shop?category=${c.slug}`} className="group relative aspect-[4/5] w-40 shrink-0 snap-start overflow-hidden rounded-2xl sm:w-auto">
                <img src={imageUrl(c.image || CATEGORY_IMAGES[c.slug])} alt="" loading="lazy" className="absolute inset-0 size-full object-cover transition duration-500 group-hover:scale-110" />
                <div className="absolute inset-0 bg-gradient-to-t from-cocoa/85 via-cocoa/20 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                  <p className="font-display text-lg">{c.name}</p>
                  <p className="text-xs text-white/70">{c.productCount} items</p>
                </div>
              </Link>
            ) : (
              <div key={i} className="aspect-[4/5] w-40 shrink-0 animate-pulse rounded-2xl bg-cream sm:w-auto" />
            )
          )}
        </div>
      </section>

      {/* FEATURED */}
      <section className="bg-blush py-16">
        <div className="container-page">
          <SectionHeading
            eyebrow={home.featuredEyebrow}
            title={home.featuredTitle}
            sub={home.featuredSubtitle}
            action={<Link to="/shop" className="link inline-flex items-center gap-1">View all <ArrowRight className="size-4" /></Link>}
          />
          {featured.isError ? (
            <ErrorState error={featured.error} onRetry={featured.refetch} />
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {featured.isLoading ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />) : featuredItems.slice(0, 8).map((p) => <ProductCard key={p._id} product={p} />)}
            </div>
          )}
        </div>
      </section>

      {/* PROMISE */}
      {home.promises?.length > 0 && (
        <section className="container-page py-16">
          <SectionHeading eyebrow="Why choose us" title={home.promiseTitle} sub={home.promiseSubtitle} />
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {home.promises.map((p, i) => {
              const Icon = contentIcon(p.icon)
              return (
                <div key={i} className="card p-6 transition hover:shadow-md">
                  <span className="grid size-12 place-items-center rounded-xl bg-honey/25"><Icon className="size-6" /></span>
                  <h3 className="mt-4 font-display text-lg">{p.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">{fillText(p.text, s)}</p>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* TESTIMONIALS */}
      {home.showTestimonials && home.testimonials?.length > 0 && (
        <section className="bg-cocoa py-16 text-white">
          <div className="container-page">
            <h2 className="text-center font-display text-3xl text-honey sm:text-4xl">{home.testimonialsTitle}</h2>
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {home.testimonials.map((t, i) => (
                <figure key={i} className="rounded-2xl border border-white/10 bg-white/5 p-6">
                  <div className="flex gap-0.5">{Array.from({ length: 5 }).map((_, j) => <Star key={j} className="size-4 fill-gold text-gold" />)}</div>
                  <blockquote className="mt-4 italic leading-relaxed text-white/85">“{t.text}”</blockquote>
                  <figcaption className="mt-4 text-sm font-semibold text-gold">{t.name} {t.where && <span className="font-normal text-white/50">· {t.where}</span>}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* NEWSLETTER */}
      <section className="bg-cream py-16">
        <div className="container-page max-w-xl text-center">
          <h2 className="h-display text-3xl">{home.newsletterTitle || "Get fresh deals weekly"}</h2>
          {home.newsletterText && <p className="mt-3 text-muted">{home.newsletterText}</p>}
          <div className="mt-6"><NewsletterForm /></div>
        </div>
      </section>
    </>
  )
}
