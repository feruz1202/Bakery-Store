import { useRef, useState } from "react"
import { Link } from "react-router-dom"
import { useMutation, useQuery } from "@tanstack/react-query"
import { api, imageUrl } from "../lib/api"
import { useCategories, useDocumentTitle, useSettings } from "../hooks/queries"
import { useAuth } from "../context/AuthContext"
import { som } from "../lib/format"
import { fillText } from "../lib/contentIcons"
import { useTemplateMotion } from "../lib/templateMotion"
import Pop from "../components/Pop"
import { Announcement } from "../components/layout/StoreLayout"
import { ProfileBanner } from "../components/nudges/ProfileProgress"
import { Button, ErrorState, Skeleton } from "../components/ui"

// Homepage laid out like the 8B bakery template (styles/template.css, MIT): a cyan opening panel
// with a tray of bakes, the "oven" list, ordering steps dealt as cards, category frames, promise
// stickers, review ribbons, questions and a visit block. Every word and number comes from the
// shop's own products, settings and Website-editor content.

const CATEGORY_IMAGES = { bread: "/sourdough.jpg", pastry: "/crossaint.jpg", cake: "/berry-cake.jpg", cookie: "/pie.jpg", drink: "/lime-mojito.jpg" }
const sentence = (t = "") => (t && t === t.toUpperCase() ? t.charAt(0) + t.slice(1).toLowerCase() : t)
const hourLabel = (h) => `${String(h).padStart(2, "0")}:00`

function Opening({ hero, items, loading }) {
  const rest = [hero?.title, hero?.highlight].filter(Boolean).join(" ")
  return (
    <section id="opening">
      <div className="o-inside m-surface">
        <Announcement className="relative z-[2] pb-4" />
        <div className="o-lidpanel o-print">
          {!hero ? (
            <div className="space-y-4"><Skeleton className="h-20 w-full" /><Skeleton className="h-6 w-3/4" /></div>
          ) : (
            <>
              <h1 className="m-text-2">{rest} {hero.titleEnd && <span className="o-chip">{hero.titleEnd}</span>}</h1>
              {hero.subtitle && <p className="m-text">{hero.subtitle}</p>}
              <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
                <Button size="lg" to="/shop">{hero.primaryCta || "Shop now"}</Button>
                {hero.secondaryCta && <Link to="/about" className="m-link">{hero.secondaryCta}</Link>}
              </div>
              {hero.badge && <p className="m-text-4 o-lidnote">{sentence(hero.badge)}</p>}
            </>
          )}
        </div>
        {(loading || items.length > 0) && (
          <ul className="o-tray" data-8b-items=":scope > .m-card">
            {(loading ? Array.from({ length: 6 }) : items).map((p, i) => (
              <li key={p?._id || i} className="m-card">
                {p ? (
                  <Link to={`/product/${p.slug || p._id}`} className="contents">
                    <div className="m-card__photo"><img src={imageUrl(p.image)} alt={p.name} loading={i < 3 ? "eager" : "lazy"} /></div>
                    <ul className="m-card__tags">
                      {p.badge && <li className="m-badge-2">{p.badge}</li>}
                      <li className="m-badge capitalize">{p.category}</li>
                    </ul>
                    <h3 className="m-text-3">{p.name}</h3>
                    {p.description && <p className="m-text m-card__copy line-clamp-2">{p.description}</p>}
                    <span className="m-text-5 o-price">{som(p.price)}</span>
                  </Link>
                ) : (
                  <Skeleton className="aspect-[4/5] w-full" />
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

function Oven({ title, note, names }) {
  if (names.length < 3) return null
  return (
    <section id="oven">
      <div className="m-surface ov">
        <Pop className="m-text-2 ov__title" text={title} />
        {note && <p className="m-text-4 ov__note" data-8b-motion="scribble">{note}</p>}
        <ul className="ov__list" data-8b-items=":scope > li">
          {names.map((n) => <li key={n} className="m-text-6 ov__item">{n}</li>)}
        </ul>
        <div className="mt-10 flex justify-center"><Button size="lg" variant="gold" to="/shop">See the whole shop</Button></div>
      </div>
    </section>
  )
}

function Steps({ s }) {
  if (!s) return null
  const cfg = s.payments || {}
  const online = ["payme", "click", "cards", "qr"].filter((k) => cfg[k])
  const pays = online.length
    ? ["Cash", ...online.map((k) => ({ payme: "Payme", click: "Click", cards: "a saved card", qr: "a QR code" })[k])]
    : ["Cash", "card on delivery"]
  const steps = [
    { img: "/bread.jpg", title: "Pick your bakes", text: "Fill a basket from the shop. Every product page lists what’s in it." },
    { img: "/crossaint.jpg", title: "Choose a time", text: `Order before ${hourLabel(s.sameDayCutoffHour ?? 18)} for today, or up to ${s.maxDaysAhead ?? 14} days ahead.${s.deliverySlots?.length ? ` Windows: ${s.deliverySlots.join(", ")}.` : ""}` },
    { img: "/employee.jpg", title: "Pay your way", text: `${pays.join(", ").replace(/, ([^,]*)$/, " or $1")}.` },
    { img: "/round-bread.jpg", title: s.pickupEnabled ? "Delivered or collected" : "Delivered", text: `Delivery is ${som(s.deliveryFee)}${s.freeDeliveryThreshold > 0 ? `, free over ${som(s.freeDeliveryThreshold)}` : ""}.${s.pickupEnabled ? " Pickup at the bakery is free." : ""}` },
  ]
  const rot = [[-1.5, -4], [1, 2.5], [-0.5, -2], [1.5, 3.5]]
  return (
    <section id="steps">
      <div className="m-surface st">
        <div className="st__head">
          <div>
            <Pop className="m-text-2" text="How ordering works" />
            <p className="m-text-4 st__note" data-8b-motion="scribble">Four steps, then we start baking.</p>
          </div>
          <Button size="lg" to="/shop">Start an order</Button>
        </div>
        <ol className="st__fan" data-8b-items=":scope > .st__card">
          {steps.map((st, i) => (
            <li key={st.title} className="m-card st__card" style={{ "--steps-li-m-card-rotate-4-from": `${rot[i][0]}deg`, "--steps-li-m-card-rotate-4-to": `${rot[i][1]}deg` }}>
              <div className="m-card__photo"><img src={st.img} alt="" loading="lazy" /></div>
              <span className="m-text-4 st__step">Step {i + 1}</span>
              <h3 className="m-text-3">{st.title}</h3>
              <p className="m-text m-card__copy">{st.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

function Categories({ title, cats }) {
  if (!cats?.length) return null
  return (
    <section id="favourites">
      <div className="m-surface fv">
        <div className="fv__head">
          <Pop className="m-text-2" text={title} />
        </div>
        <ul className="fv__row" data-8b-items=":scope > li">
          {cats.map((c, i) => (
            <li key={c._id} className="fv__item" data-8b-motion="tumble" style={{ "--tumble-rotate-from": `${i % 2 ? -26 : 26}deg`, "--tumble-rotate-to": "0deg" }}>
              <Link to={`/shop?category=${c.slug}`} className="contents">
                <div className="fv__frame"><img src={imageUrl(c.image || CATEGORY_IMAGES[c.slug] || "/bread.jpg")} alt="" loading="lazy" /></div>
                <span className="m-burst fv__year" data-8b-motion="stamp">{c.productCount}</span>
                <h3 className="m-text-3">{c.name}</h3>
                <p className="m-text fv__by">{c.productCount === 1 ? "1 item" : `${c.productCount} items`} in the shop</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function Why({ title, promises, s }) {
  if (!promises?.length) return null
  const list = promises.slice(0, 6)
  const rot = [[28, -5], [-28, 4], [28, 3], [-28, -4], [28, -2.5], [-28, 5]]
  const ring = `${title} · ${title} · `
  return (
    <section id="why">
      <div className="m-surface wy">
        <svg className="wy__blobs" viewBox="0 0 1440 800" preserveAspectRatio="none" aria-hidden="true"><path d="M-40 520C80 430 210 470 300 560 390 650 330 760 460 820L-40 820ZM1480 -20C1360 40 1300 140 1340 250 1380 360 1300 430 1180 400 1060 370 980 250 1020 140 1060 30 1000 -20 960 -20Z" /></svg>
        <h2 className="sr-only">{title}</h2>
        <div className="wy__stage">
          <div className="wy__mark" aria-hidden="true">
            <svg className="wy__ring" viewBox="0 0 300 300"><defs><path id="wy-path" d="M150 150m-112 0a112 112 0 1 1 224 0a112 112 0 1 1-224 0" /></defs><circle cx="150" cy="150" r="70" /><text><textPath href="#wy-path" textLength="700" lengthAdjust="spacing">{ring}</textPath></text></svg>
            <svg className="wy__logo" viewBox="0 0 40 40"><path d="M20 31V12M20 17c-4-1-6-4-6-7 4 1 6 4 6 7Zm0 0c4-1 6-4 6-7-4 1-6 4-6 7Zm0 7c-4-1-6-4-6-7 4 1 6 4 6 7Zm0 0c4-1 6-4 6-7-4 1-6 4-6 7Z" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" /></svg>
          </div>
          <ul className="wy__stickers" data-8b-items=":scope > li">
            {list.map((p, i) => (
              <li key={i} className="m-text-6 wy__sticker" title={fillText(p.text, s)} style={{ "--why-li-m-text-6-rotate-from": `${rot[i][0]}deg`, "--why-li-m-text-6-rotate-to": `${rot[i][1]}deg` }}>{p.title}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

function Reviews({ title, list }) {
  if (!list?.length) return null
  const half = Math.ceil(list.length / 2)
  const bands = list.length > 1 ? [list.slice(0, half), list.slice(half)] : [list]
  const row = (items, hidden) => (
    <ul className="rv__row" data-8b-items=":scope > li" aria-hidden={hidden || undefined}>
      {items.map((t, i) => (
        <li key={i} className="m-text-6 rv__quote"><span>“{t.text}” <span className="rv__who">{t.name}{t.where && `, ${t.where}`}</span></span></li>
      ))}
    </ul>
  )
  return (
    <section id="reviews">
      <h2 className="sr-only">{title}</h2>
      {bands.map((b, i) => (
        <div key={i} className={`rv__band rv__band--${i ? "b" : "a"}`}>
          <div className="rv__track">{row(b)}{row(b, true)}</div>
        </div>
      ))}
    </section>
  )
}

function Faq({ faq, s }) {
  if (!faq?.length) return null
  return (
    <section id="faq">
      <svg className="fq__blobs" viewBox="0 0 1440 900" preserveAspectRatio="none" aria-hidden="true"><path d="M-60 120C120 60 260 160 240 320 220 480 60 520 120 700 160 820 60 900-60 900ZM1500 300C1320 260 1180 360 1220 500 1260 640 1400 640 1380 800 1370 880 1440 920 1500 920Z" /></svg>
      <Pop className="m-text-2" text="Fair questions" />
      <p className="m-text-4 fq__note" data-8b-motion="scribble">Asked at the counter at least once a day.</p>
      <div className="fq__list" data-8b-items=":scope > details">
        {faq.slice(0, 5).map((f, i) => (
          <details key={i} className="fq__item">
            <summary><span className="m-text-3 fq__q">{f.q}</span><span className="fq__icon" aria-hidden="true" /></summary>
            <p className="m-text">{fillText(f.a, s)}</p>
          </details>
        ))}
      </div>
      <Link className="m-link fq__more" to="/faq">All questions about delivery and orders</Link>
    </section>
  )
}

function Visit({ s, photo }) {
  const { user } = useAuth()
  const [form, setForm] = useState({ name: user ? `${user.firstName} ${user.lastName || ""}`.trim() : "", email: user?.email || "", subject: "A custom cake", message: "" })
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const m = useMutation({ mutationFn: () => api("/contact", { method: "POST", body: form }) })
  const errs = Object.fromEntries((m.error?.details || []).map((d) => [d.field, d.message]))
  if (!s) return null
  return (
    <section id="visit">
      <div className="vs__info">
        <Pop className="m-text-2" text="Come by, or just ask" />
        {s.address && <address className="m-text-3 vs__addr">{s.address}</address>}
        {s.openingHours && (
          <dl className="vs__hours">
            <div><dt className="m-text-5">Open</dt><dd className="m-text">{s.openingHours}</dd></div>
            {s.pickupEnabled && <div><dt className="m-text-5">Pickup</dt><dd className="m-text">Free, from the counter</dd></div>}
          </dl>
        )}
        <p className="m-text vs__contact">
          {s.phone && <a className="m-link" href={`tel:${s.phone.replace(/\s/g, "")}`}>{s.phone}</a>}
          {s.phone && s.email && " · "}
          {s.email && <a className="m-link" href={`mailto:${s.email}`}>{s.email}</a>}
        </p>
        {photo && <figure className="vs__photo" data-8b-motion="tumble" style={{ "--tumble-rotate-from": "22deg", "--tumble-rotate-to": "-4deg" }}><img src={imageUrl(photo)} alt="Inside the Farine & Co. bakery" loading="lazy" /></figure>}
      </div>
      <form className="vs__form" onSubmit={(e) => { e.preventDefault(); m.mutate() }}>
        <h3 className="m-text-3">Cakes, catering, or a question</h3>
        {m.isSuccess ? (
          <p className="m-text vs__status" role="status">{m.data?.message || "Thanks! We’ll reply within one business day."}</p>
        ) : (
          <>
            <label className="m-text-5" htmlFor="vs-name">Your name</label>
            <input className="m-field" id="vs-name" type="text" autoComplete="name" required minLength={2} value={form.name} onChange={set("name")} aria-invalid={!!errs.name} />
            {errs.name && <p className="text-sm text-[var(--color-error)]">{errs.name}</p>}
            <label className="m-text-5" htmlFor="vs-email">Email</label>
            <input className="m-field" id="vs-email" type="email" autoComplete="email" required value={form.email} onChange={set("email")} aria-invalid={!!errs.email} />
            {errs.email && <p className="text-sm text-[var(--color-error)]">{errs.email}</p>}
            <label className="m-text-5" htmlFor="vs-what">What is it about?</label>
            <select className="m-field" id="vs-what" value={form.subject} onChange={set("subject")}>
              <option>A custom cake</option>
              <option>Catering or a large order</option>
              <option>An order I placed</option>
              <option>Something else</option>
            </select>
            <label className="m-text-5" htmlFor="vs-note">Day, flavours, anything else</label>
            <textarea className="m-field" id="vs-note" rows={4} required minLength={10} maxLength={3000} value={form.message} onChange={set("message")} aria-invalid={!!errs.message} />
            {errs.message && <p className="text-sm text-[var(--color-error)]">{errs.message}</p>}
            {m.isError && !Object.keys(errs).length && <p className="text-sm text-[var(--color-error)]" role="alert">{m.error.message}</p>}
            <Button type="submit" size="lg" loading={m.isPending}>Send it to the bakers</Button>
          </>
        )}
      </form>
    </section>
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
    queryKey: ["products", "popular", 12],
    queryFn: () => api("/products", { params: { sort: "popular", limit: 12, inStock: true } }),
  })
  const hero = s?.content?.hero
  const home = s?.content?.home || {}
  const about = s?.content?.about || {}
  const feat = featured.data?.items || []
  const pop = popular.data?.items || []
  const tray = [...feat, ...pop.filter((p) => !feat.some((f) => f._id === p._id))].slice(0, 6)
  const ovenNames = [...new Set([...pop, ...feat].map((p) => p.name))].slice(0, 10)

  const root = useRef(null)
  useTemplateMotion(root, [s, tray.length, ovenNames.length, cats.data?.length])

  return (
    <div ref={root}>
      <Opening hero={hero} items={tray} loading={featured.isLoading} />
      <div className="pt-3"><ProfileBanner /></div>
      {featured.isError && <ErrorState error={featured.error} onRetry={featured.refetch} />}
      <Oven title={home.featuredTitle || "Fresh from the oven"} note={home.featuredSubtitle} names={ovenNames} />
      <Steps s={s} />
      <Categories title={home.categoriesTitle || "Shop by category"} cats={cats.data} />
      <Why title={home.promiseTitle || "The Farine promise"} promises={home.promises} s={s} />
      {home.showTestimonials && <Reviews title={home.testimonialsTitle} list={home.testimonials} />}
      <Faq faq={s?.content?.faq} s={s} />
      <Visit s={s} photo={about.image} />
    </div>
  )
}
