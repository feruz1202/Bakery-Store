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
  { to: "/about", label: "Our Story" },
  { to: "/contact", label: "Contact" },
  { to: "/track", label: "Track Order" },
]

export function Logo({ light }) {
  return (
    <Link to="/" className="flex items-center gap-2" aria-label="Farine & Co. home">
      <span className={cn("grid size-9 place-items-center rounded-xl", light ? "bg-honey/15" : "bg-cocoa")}>
        <Wheat className="size-5 text-honey" />
      </span>
      <span className={cn("font-display text-xl font-semibold tracking-tight", light ? "text-honey" : "text-cocoa")}>
        Farine <span className="text-gold">&</span> Co.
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
        className="h-10 w-full rounded-xl border border-line bg-cream/50 pl-9 pr-3 text-sm placeholder:text-muted/70 focus:border-gold focus:bg-white focus:outline-none focus:ring-4 focus:ring-gold/15"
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
      <Link to="/login" className="hidden items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold hover:bg-cream sm:flex">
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

  const link = ({ isActive }) => cn("rounded-lg px-3 py-2 text-sm font-medium transition", isActive ? "text-gold" : "text-cocoa hover:text-gold")

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-paper/90 backdrop-blur-md">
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
              <span className={cn("absolute -right-0.5 -top-0.5 grid min-w-5 place-items-center rounded-full bg-gold px-1 text-[11px] font-bold text-white", bump && "animate-pop")}>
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
    return <div className="bg-red-700 px-4 py-2 text-center text-xs font-medium text-white sm:text-sm">We're not taking online orders right now — please check back soon.</div>
  }
  if (!data.announcement?.enabled || !data.announcement.text) return null
  return <div className="bg-cocoa px-4 py-2 text-center text-xs font-medium text-honey sm:text-sm">{data.announcement.text}</div>
}

function Footer() {
  const { data: s } = useSettings()
  const col = "flex flex-col gap-2.5 text-sm"
  const a = "text-white/60 transition hover:text-honey"
  return (
    <footer className="mt-auto bg-cocoa text-white">
      <div className="container-page grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <Logo light />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/60">
            Stone-hearth bread, laminated pastries and celebration cakes, baked fresh every morning since 1987.
          </p>
          <div className="mt-6 max-w-sm"><NewsletterForm dark /></div>
        </div>
        <div className={col}>
          <h3 className="mb-1 font-display text-honey">Shop</h3>
          <Link className={a} to="/shop">All products</Link>
          <Link className={a} to="/shop?category=bread">Bread</Link>
          <Link className={a} to="/shop?category=pastry">Pastries</Link>
          <Link className={a} to="/shop?category=cake">Cakes</Link>
        </div>
        <div className={col}>
          <h3 className="mb-1 font-display text-honey">Help</h3>
          <Link className={a} to="/track">Track your order</Link>
          <Link className={a} to="/faq">FAQ & delivery</Link>
          <Link className={a} to="/contact">Contact us</Link>
          <Link className={a} to="/privacy">Privacy policy</Link>
          <Link className={a} to="/terms">Terms of service</Link>
        </div>
        <div className={col}>
          <h3 className="mb-1 font-display text-honey">Visit us</h3>
          <span className="flex gap-2 text-white/60"><MapPin className="mt-0.5 size-4 shrink-0" />{s?.address || "Tashkent"}</span>
          <span className="flex gap-2 text-white/60"><Clock className="mt-0.5 size-4 shrink-0" />{s?.openingHours}</span>
          {s?.phone && <a className={cn(a, "flex gap-2")} href={`tel:${s.phone.replace(/\s/g, "")}`}><Phone className="mt-0.5 size-4 shrink-0" />{s.phone}</a>}
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="container-page py-5 text-center text-xs text-white/50">© {new Date().getFullYear()} Farine & Co. Bakery. All rights reserved.</p>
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
