import { useEffect, useRef, useState } from "react"
import { Link, NavLink, Outlet, ScrollRestoration, useNavigate } from "react-router-dom"
import { Heart, LogOut, Menu, Package, Search, ShoppingBag, User, X, LayoutDashboard, Wheat, Phone, MapPin, Clock } from "lucide-react"
import { useAuth } from "../../context/AuthContext"
import { useCart } from "../../context/CartContext"
import { useSettings } from "../../hooks/queries"
import { cn } from "../../lib/format"
import CartDrawer from "./CartDrawer"
import NewsletterForm from "../NewsletterForm"

const NAV = [
  { to: "/shop", label: "Shop" },
  { to: "/about", label: "Our story" },
  { to: "/contact", label: "Contact" },
  { to: "/track", label: "Track order" },
]

export function Logo({ light }) {
  return (
    <Link to="/" className="flex items-center gap-2" aria-label="Farine & Co. home">
      <span className="grid size-9 place-items-center rounded-full bg-honey text-cocoa">
        <Wheat className="size-[18px]" strokeWidth={1.75} />
      </span>
      <span className={cn("whitespace-nowrap font-display text-[1.35rem] font-medium tracking-tight", light ? "text-white" : "text-cocoa")}>
        Farine &amp; Co.
      </span>
    </Link>
  )
}

function SearchBox({ onDone, autoFocus }) {
  const navigate = useNavigate()
  const [q, setQ] = useState("")
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault()
        navigate(q.trim() ? `/shop?q=${encodeURIComponent(q.trim())}` : "/shop")
        setQ("")
        onDone?.()
      }}
      className="relative"
    >
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
      <input
        autoFocus={autoFocus}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search sourdough, croissants…"
        aria-label="Search products"
        className="h-10 w-full rounded-full border border-field bg-cream pl-9 pr-4 text-sm placeholder:text-muted transition-[border-color,background-color] focus:border-gold focus:bg-white focus:outline-none focus:ring-4 focus:ring-gold/15"
      />
    </form>
  )
}

function UserMenu() {
  const { user, logout, isStaff } = useAuth()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const navigate = useNavigate()
  useEffect(() => {
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false)
    document.addEventListener("mousedown", close)
    return () => document.removeEventListener("mousedown", close)
  }, [])

  if (!user) {
    return (
      <Link to="/login" className="hidden items-center gap-2 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-semibold transition-colors hover:bg-cream sm:flex">
        <User className="size-5" /> Sign in
      </Link>
    )
  }
  const item = "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm hover:bg-cream"
  return (
    <div ref={ref} className="relative hidden sm:block">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-cream">
        <span className="grid size-8 place-items-center rounded-full bg-honey/30 text-sm font-bold">{user.firstName?.[0]}</span>
        <span className="hidden text-sm font-semibold lg:inline">{user.firstName}</span>
      </button>
      {open && (
        <div className="absolute right-0 top-12 w-56 rounded-2xl border border-line bg-white p-2 shadow-xl animate-fade-in" onClick={() => setOpen(false)}>
          <p className="truncate px-3 pb-2 pt-1 text-xs text-muted">{user.email}</p>
          {isStaff && <Link to="/admin" className={item}><LayoutDashboard className="size-4" /> Admin dashboard</Link>}
          <Link to="/account" className={item}><User className="size-4" /> My account</Link>
          <Link to="/account/orders" className={item}><Package className="size-4" /> My orders</Link>
          <Link to="/account/wishlist" className={item}><Heart className="size-4" /> Wishlist</Link>
          <hr className="my-1 border-line" />
          <button onClick={() => { logout(); navigate("/") }} className={cn(item, "text-red-600")}><LogOut className="size-4" /> Sign out</button>
        </div>
      )}
    </div>
  )
}

function Navbar() {
  const { count, openDrawer } = useCart()
  const { user, logout, isStaff } = useAuth()
  const [mobile, setMobile] = useState(false)
  const [bump, setBump] = useState(false)
  const prev = useRef(count)
  useEffect(() => {
    if (count > prev.current) {
      setBump(true)
      const t = setTimeout(() => setBump(false), 350)
      prev.current = count
      return () => clearTimeout(t)
    }
    prev.current = count
  }, [count])

  const link = ({ isActive }) => cn("whitespace-nowrap rounded-full px-3.5 py-2 text-[15px] font-medium transition-colors", isActive ? "bg-cream text-cocoa" : "text-cocoa-700 hover:bg-cream hover:text-cocoa")

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-paper">
      <div className="container-page flex h-16 items-center gap-4">
        <button className="-ml-2 grid size-10 place-items-center rounded-lg hover:bg-cream md:hidden" onClick={() => setMobile(true)} aria-label="Open menu">
          <Menu className="size-5" />
        </button>
        <Logo />
        <nav className="ml-6 hidden items-center gap-1 md:flex" aria-label="Main">
          {NAV.map((n) => <NavLink key={n.to} to={n.to} className={link}>{n.label}</NavLink>)}
        </nav>
        <div className="ml-auto hidden w-64 lg:block"><SearchBox /></div>
        <div className="ml-auto flex items-center gap-1 lg:ml-2">
          {user && (
            <Link to="/account/wishlist" className="hidden size-10 place-items-center rounded-xl hover:bg-cream sm:grid" aria-label="Wishlist">
              <Heart className="size-5" />
            </Link>
          )}
          <UserMenu />
          <button onClick={openDrawer} className="relative grid size-10 place-items-center rounded-xl hover:bg-cream" aria-label={`Cart, ${count} items`}>
            <ShoppingBag className="size-5" />
            {count > 0 && (
              <span className={cn("absolute -right-0.5 -top-0.5 grid min-w-5 place-items-center rounded-full bg-honey px-1 text-[11px] font-bold text-cocoa", bump && "animate-pop")}>
                {count > 99 ? "99+" : count}
              </span>
            )}
          </button>
        </div>
      </div>

      {mobile && (
        <div className="fixed inset-0 z-[60] md:hidden">
          <div className="absolute inset-0 bg-cocoa/40" onClick={() => setMobile(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[85%] max-w-sm flex-col bg-paper p-5 shadow-2xl animate-fade-in" onClick={(e) => e.target.closest("a, button[data-close]") && setMobile(false)}>
            <div className="mb-5 flex items-center justify-between">
              <Logo />
              <button onClick={() => setMobile(false)} aria-label="Close menu" className="grid size-10 place-items-center rounded-lg hover:bg-cream"><X className="size-5" /></button>
            </div>
            <SearchBox onDone={() => setMobile(false)} />
            <nav className="mt-4 flex flex-col">
              {NAV.map((n) => <NavLink key={n.to} to={n.to} className={({ isActive }) => cn("rounded-lg px-3 py-3 font-medium", isActive ? "bg-cream text-gold" : "hover:bg-cream")}>{n.label}</NavLink>)}
            </nav>
            <hr className="my-4 border-line" />
            {user ? (
              <div className="flex flex-col">
                {isStaff && <Link to="/admin" className="rounded-lg px-3 py-3 font-medium hover:bg-cream">Admin dashboard</Link>}
                <Link to="/account" className="rounded-lg px-3 py-3 font-medium hover:bg-cream">My account</Link>
                <Link to="/account/orders" className="rounded-lg px-3 py-3 font-medium hover:bg-cream">My orders</Link>
                <Link to="/account/wishlist" className="rounded-lg px-3 py-3 font-medium hover:bg-cream">Wishlist</Link>
                <button data-close onClick={logout} className="rounded-lg px-3 py-3 text-left font-medium text-red-600 hover:bg-red-50">Sign out</button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link to="/login" className="rounded-xl border border-cocoa py-2.5 text-center font-semibold">Sign in</Link>
                <Link to="/register" className="rounded-xl bg-cocoa py-2.5 text-center font-semibold text-white">Join</Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  )
}

function Announcement() {
  const { data } = useSettings()
  if (!data) return null
  if (!data.acceptingOrders) {
    return <div className="bg-red-700 px-4 py-2 text-center text-xs font-medium text-white sm:text-sm">We’re not taking online orders right now. Please check back soon.</div>
  }
  if (!data.announcement?.enabled || !data.announcement.text) return null
  return <div className="bg-honey px-4 py-2 text-center text-sm font-medium text-cocoa">{data.announcement.text}</div>
}

const SOCIALS = [
  ["instagram", "Instagram", "M12 2.2c3.2 0 3.6 0 4.8.1 3.3.1 4.8 1.7 4.9 4.9.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.8c-.1 3.2-1.7 4.8-4.9 4.9-1.3.1-1.6.1-4.8.1s-3.6 0-4.8-.1c-3.3-.1-4.8-1.7-4.9-4.9C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.8C2.4 3.9 3.9 2.4 7.2 2.3 8.4 2.2 8.8 2.2 12 2.2zm0 4.9a4.9 4.9 0 1 0 0 9.8 4.9 4.9 0 0 0 0-9.8zm0 8.1a3.2 3.2 0 1 1 0-6.4 3.2 3.2 0 0 1 0 6.4zm5.1-9.4a1.2 1.2 0 1 0 0 2.3 1.2 1.2 0 0 0 0-2.3z"],
  ["telegram", "Telegram", "M21.9 4.3 18.7 19.4c-.2 1-.9 1.3-1.7.8l-4.8-3.5-2.3 2.2c-.3.3-.5.5-1 .5l.3-4.9 8.9-8c.4-.3-.1-.5-.6-.2L6.5 13.2l-4.7-1.5c-1-.3-1-1 .2-1.5l18.5-7.1c.9-.3 1.6.2 1.4 1.2z"],
  ["facebook", "Facebook", "M22 12a10 10 0 1 0-11.6 9.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.5h-1.3c-1.2 0-1.6.8-1.6 1.6V12h2.8l-.4 2.9h-2.3v7A10 10 0 0 0 22 12z"],
  ["tiktok", "TikTok", "M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.1v12.4a2.6 2.6 0 1 1-2.6-2.6c.3 0 .5 0 .8.1V9.7a5.7 5.7 0 1 0 4.9 5.7V9a7.3 7.3 0 0 0 4.3 1.4V7.3a4.3 4.3 0 0 1-3.2-1.5z"],
]

function SocialLinks({ socials }) {
  const links = SOCIALS.filter(([k]) => /^https?:\/\//.test(socials?.[k] || ""))
  if (!links.length) return null
  return (
    <div className="mt-5 flex gap-2">
      {links.map(([k, label, d]) => (
        <a key={k} href={socials[k]} target="_blank" rel="noreferrer noopener" aria-label={label} className="grid size-10 place-items-center rounded-full bg-cream-dark text-cocoa transition-colors hover:bg-honey">
          <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden="true"><path d={d} /></svg>
        </a>
      ))}
    </div>
  )
}

function Footer() {
  const { data: s } = useSettings()
  const home = s?.content?.home || {}
  const col = "flex flex-col gap-3 text-[15px]"
  const a = "text-cocoa-700 transition-colors hover:text-gold"
  const head = "mb-1 text-sm text-muted"
  return (
    <footer className="mt-auto bg-cream">
      <div className="container-page py-16 sm:py-20">
        {s?.content?.footer?.tagline && (
          <p className="h-display max-w-[28ch] text-[clamp(1.75rem,2vw+1rem,2.75rem)] leading-tight">{s.content.footer.tagline}</p>
        )}
        <div className="mt-14 grid gap-10 border-t border-line pt-10 md:grid-cols-2 lg:grid-cols-12">
          <div className={cn(col, "lg:col-span-2")}>
            <h3 className={head}>Shop</h3>
            <Link className={a} to="/shop">All products</Link>
            <Link className={a} to="/shop?category=bread">Bread</Link>
            <Link className={a} to="/shop?category=pastry">Pastries</Link>
            <Link className={a} to="/shop?category=cake">Cakes</Link>
          </div>
          <div className={cn(col, "lg:col-span-2")}>
            <h3 className={head}>Help</h3>
            <Link className={a} to="/track">Track your order</Link>
            <Link className={a} to="/faq">FAQ and delivery</Link>
            <Link className={a} to="/contact">Contact us</Link>
            <Link className={a} to="/privacy">Privacy policy</Link>
            <Link className={a} to="/terms">Terms of service</Link>
          </div>
          <div className={cn(col, "lg:col-span-3")}>
            <h3 className={head}>Visit us</h3>
            <span className="flex gap-2.5 text-cocoa-700"><MapPin className="mt-0.5 size-4 shrink-0 text-muted" strokeWidth={1.5} />{s?.address || "Tashkent"}</span>
            <span className="flex gap-2.5 text-cocoa-700"><Clock className="mt-0.5 size-4 shrink-0 text-muted" strokeWidth={1.5} />{s?.openingHours}</span>
            {s?.phone && <a className={cn(a, "flex gap-2.5")} href={`tel:${s.phone.replace(/\s/g, "")}`}><Phone className="mt-0.5 size-4 shrink-0 text-muted" strokeWidth={1.5} />{s.phone}</a>}
            <SocialLinks socials={s?.content?.socials} />
          </div>
          <div className="lg:col-span-5">
            <h3 className="font-display text-xl font-medium">{home.newsletterTitle || "Get fresh deals weekly"}</h3>
            {home.newsletterText && <p className="mt-2 max-w-md text-[15px] text-muted">{home.newsletterText}</p>}
            <div className="mt-4 max-w-md"><NewsletterForm /></div>
          </div>
        </div>
        <div className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
          <Logo />
          <p className="text-sm text-muted">© {new Date().getFullYear()} {s?.content?.footer?.copyright ?? "Farine & Co. Bakery. All rights reserved."}</p>
        </div>
      </div>
    </footer>
  )
}

export default function StoreLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2">Skip to content</a>
      <Announcement />
      <Navbar />
      <main id="main" className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <CartDrawer />
      <ScrollRestoration />
    </div>
  )
}
