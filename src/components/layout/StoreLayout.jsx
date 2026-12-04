import { useEffect, useRef, useState } from "react"
import { Link, NavLink, Outlet, ScrollRestoration, useLocation, useNavigate } from "react-router-dom"
import { Heart, LayoutDashboard, LogOut, Package, Search, ShoppingBag, User, X } from "lucide-react"
import { useAuth } from "../../context/AuthContext"
import { useCart } from "../../context/CartContext"
import { useSettings } from "../../hooks/queries"
import { cn } from "../../lib/format"
import CartDrawer from "./CartDrawer"
import NewsletterForm from "../NewsletterForm"
import SignupPrompt from "../nudges/SignupPrompt"
import { ProfileBanner, ProfileDot } from "../nudges/ProfileProgress"

// Header, phone menu and footer follow the 8B bakery template (styles/template.css, MIT):
// a floating bar with the logo on a yellow tab and pill links that hides on scroll down,
// a magenta full-screen phone menu, and a violet footer with a giant wordmark.

const NAV = [
  { to: "/shop", label: "Shop" },
  { to: "/about", label: "Our story" },
  { to: "/faq", label: "FAQ" },
  { to: "/track", label: "Track order" },
  { to: "/contact", label: "Contact" },
]

/** The bakery's mark: three wheat strokes in a ring, drawn like the template's logo. */
export function Mark({ className }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <circle cx="20" cy="20" r="17.5" fill="none" stroke="currentColor" strokeWidth="3" />
      <path d="M20 31V12M20 17c-4-1-6-4-6-7 4 1 6 4 6 7Zm0 0c4-1 6-4 6-7-4 1-6 4-6 7Zm0 7c-4-1-6-4-6-7 4 1 6 4 6 7Zm0 0c4-1 6-4 6-7-4 1-6 4-6 7Z" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}

export function Logo({ className }) {
  return (
    <Link to="/" className={cn("nav__logo", className)} aria-label="Farine & Co., home">
      <Mark className="size-[38px]" />
      <span className="nav__word">Farine</span><span className="nav__sub">&amp; Co.<br />Bakery</span>
    </Link>
  )
}

function SearchBox({ onDone, autoFocus, big }) {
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
      <Search className={cn("pointer-events-none absolute left-4 top-1/2 -translate-y-1/2", big ? "size-5" : "size-4")} aria-hidden="true" />
      <input autoFocus={autoFocus} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search sourdough, croissants…" aria-label="Search products" className={cn("m-field !rounded-full !pl-11", !big && "!py-2.5 !text-[15px]")} />
    </form>
  )
}

function useHideOnScroll() {
  const [hidden, setHidden] = useState(false)
  useEffect(() => {
    let last = window.scrollY
    const on = () => {
      const y = window.scrollY, d = y - last
      last = y
      if (d > 0 && y > 140) setHidden(true)
      else if (d < 0) setHidden(false)
    }
    window.addEventListener("scroll", on, { passive: true })
    return () => window.removeEventListener("scroll", on)
  }, [])
  return hidden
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
  if (!user) return <Link to="/login" className="m-link-2"><User className="size-4" aria-hidden="true" />Sign in</Link>
  const item = "flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 font-display text-[15px] font-bold hover:bg-cyan"
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="m-link-2 relative">
        <span className="grid size-6 place-items-center rounded-full bg-cocoa text-xs text-white">{user.firstName?.[0]}</span>{user.firstName}
        <ProfileDot />
      </button>
      {open && (
        <div className="absolute right-0 top-[calc(100%+10px)] w-60 rounded-[18px] border-2 border-cocoa bg-white p-2 shadow-[var(--shadow-lift)] animate-fade-in" onClick={() => setOpen(false)}>
          <p className="truncate px-3 pb-2 pt-1 text-xs text-muted">{user.email}</p>
          {isStaff && <Link to="/admin" className={item}><LayoutDashboard className="size-4" /> Admin dashboard</Link>}
          <Link to="/account" className={item}><User className="size-4" /> My account</Link>
          <Link to="/account/orders" className={item}><Package className="size-4" /> My orders</Link>
          <Link to="/account/wishlist" className={item}><Heart className="size-4" /> Wishlist</Link>
          <button onClick={() => { logout(); navigate("/") }} className={cn(item, "text-[var(--color-error)]")}><LogOut className="size-4" /> Sign out</button>
        </div>
      )}
    </div>
  )
}

function CartButton() {
  const { count, openDrawer } = useCart()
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
  return (
    <button onClick={openDrawer} className="m-link-2 !bg-honey" aria-label={`Cart, ${count} items`}>
      <ShoppingBag className="size-4" aria-hidden="true" />
      <span className={cn("tabular-nums", bump && "animate-pop")}>{count > 99 ? "99+" : count}</span>
    </button>
  )
}

function Navbar() {
  const { user, logout, isStaff } = useAuth()
  const [menu, setMenu] = useState(false)
  const [search, setSearch] = useState(false)
  const hidden = useHideOnScroll()
  const toggleRef = useRef(null)
  useEffect(() => {
    if (!menu) return
    const onKey = (e) => e.key === "Escape" && (setMenu(false), toggleRef.current?.focus())
    document.addEventListener("keydown", onKey)
    document.body.style.overflow = "hidden"
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = "" }
  }, [menu])
  const pill = ({ isActive }) => cn("m-link-2", isActive && "!bg-cyan")

  return (
    <header id="navigation" className={cn(hidden && !menu && !search && "is-hidden")}>
      <Logo />
      <nav className="nav__links" aria-label="Main">
        {NAV.map((n) => <NavLink key={n.to} to={n.to} className={pill}>{n.label}</NavLink>)}
      </nav>
      <div className="flex items-center gap-1.5">
        <button className="m-link-2 max-[899.98px]:!hidden" onClick={() => setSearch((v) => !v)} aria-expanded={search} aria-label="Search"><Search className="size-4" aria-hidden="true" /></button>
        <span className="max-[899.98px]:hidden"><UserMenu /></span>
        <CartButton />
        <button ref={toggleRef} className="m-link-2 nav__toggle relative" type="button" aria-expanded={menu} aria-controls="menu" onClick={() => setMenu(true)}>Menu{user && <ProfileDot />}</button>
      </div>
      {search && (
        <div className="absolute right-0 top-[calc(100%+10px)] w-[min(420px,calc(100vw-28px))] animate-fade-in">
          <SearchBox autoFocus onDone={() => setSearch(false)} />
        </div>
      )}

      {menu && (
        <div className="menu" id="menu" role="dialog" aria-modal="true" aria-label="Menu" onClick={(e) => e.target.closest("a") && setMenu(false)}>
          <button className="m-icon menu__close" type="button" aria-label="Close the menu" onClick={() => { setMenu(false); toggleRef.current?.focus() }} autoFocus>
            <X aria-hidden="true" />
          </button>
          <SearchBox big onDone={() => setMenu(false)} />
          {NAV.map((n) => <Link key={n.to} className="menu__link" to={n.to}>{n.label}</Link>)}
          <div className="mt-4 flex flex-wrap gap-2">
            {user ? (
              <>
                {isStaff && <Link to="/admin" className="m-link-2">Admin dashboard</Link>}
                <Link to="/account" className="m-link-2">My account</Link>
                <Link to="/account/orders" className="m-link-2">My orders</Link>
                <Link to="/account/wishlist" className="m-link-2">Wishlist</Link>
                <button onClick={() => { logout(); setMenu(false) }} className="m-link-2">Sign out</button>
              </>
            ) : (
              <>
                <Link to="/login" className="m-link-2">Sign in</Link>
                <Link to="/register" className="m-link-2">Create an account</Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  )
}

/** Shop notices (closed for orders, the owner's announcement) as a tilted sticker under the bar. */
export function Announcement({ className }) {
  const { data } = useSettings()
  if (!data) return null
  const closed = !data.acceptingOrders
  if (!closed && (!data.announcement?.enabled || !data.announcement.text)) return null
  return (
    <div className={cn("flex justify-center px-4", className)}>
      <p className={cn("rotate-[-1.5deg] rounded-full border-2 border-cocoa px-4 py-1.5 text-center font-display text-sm font-bold", closed ? "bg-[var(--color-error)] text-white" : "bg-honey text-cocoa")} role={closed ? "alert" : undefined}>
        {closed ? "We’re not taking online orders right now. Please check back soon." : data.announcement.text}
      </p>
    </div>
  )
}

const SOCIALS = [
  ["instagram", "Instagram", <><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><path d="M17.2 6.8h.01" /></>],
  ["telegram", "Telegram", <path d="m21 4-3.2 15.2c-.2 1-.9 1.2-1.6.8l-4.6-3.4-2.2 2.1c-.3.3-.5.4-.9.4l.3-4.7 8.6-7.8c.4-.3-.1-.5-.6-.2L6.2 13.1l-4.5-1.4c-1-.3-1-.9.2-1.4L19.8 3.4c.8-.3 1.5.2 1.2 1.2Z" />],
  ["facebook", "Facebook", <path d="M15 3.5h-2.5A3.5 3.5 0 0 0 9 7v3H6.5v3.5H9v7h3.5v-7H15l.5-3.5h-3V7.5c0-.6.4-1 1-1H15Z" />],
  ["tiktok", "TikTok", <><path d="M13.5 3.5v11a3.5 3.5 0 1 1-3.5-3.5" /><path d="M13.5 3.5c.6 2.6 2.6 4.4 5 4.6" /></>],
]

function Footer() {
  const { data: s } = useSettings()
  const home = s?.content?.home || {}
  const socials = SOCIALS.filter(([k]) => /^https?:\/\//.test(s?.content?.socials?.[k] || ""))
  return (
    <footer id="footer" className="m-text">
      <div className="ft">
        <div className="ft__brand">
          <p className="m-text-6 ft__word" style={{ "--len": 6 }}>Farine</p>
          <p className="m-text ft__tag max-w-[40em]">{s?.content?.footer?.tagline || "Farine & Co. Bakery"}{s?.address && <> · {s.address}</>}</p>
        </div>
        <NewsletterForm label={home.newsletterTitle || "Get fresh deals by email"} />
        <nav className="ft__links" aria-label="Footer">
          <Link className="m-link" to="/shop">Shop</Link>
          <Link className="m-link" to="/about">Our story</Link>
          <Link className="m-link" to="/faq">FAQ and delivery</Link>
          <Link className="m-link" to="/track">Track your order</Link>
          <Link className="m-link" to="/contact">Contact</Link>
        </nav>
        <div className="ft__social">
          {socials.map(([k, label, icon]) => (
            <a key={k} className="m-icon" href={s.content.socials[k]} target="_blank" rel="noreferrer noopener" aria-label={`Farine & Co. on ${label}`}><svg viewBox="0 0 24 24" aria-hidden="true">{icon}</svg></a>
          ))}
          {s?.phone && <a className="m-icon" href={`tel:${s.phone.replace(/\s/g, "")}`} aria-label={`Call Farine & Co., ${s.phone}`}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h3.5l1.7 4.3-2.2 1.4a11 11 0 0 0 6.3 6.3l1.4-2.2L20 15.5V19a1.5 1.5 0 0 1-1.6 1.5A16 16 0 0 1 3.5 5.6 1.5 1.5 0 0 1 5 4Z" /></svg></a>}
          {s?.email && <a className="m-icon" href={`mailto:${s.email}`} aria-label="Email Farine & Co."><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5.5" width="17" height="13" rx="2" /><path d="m4 7 8 6 8-6" /></svg></a>}
        </div>
        <div className="ft__small m-text">
          <span>© {new Date().getFullYear()} {s?.content?.footer?.copyright ?? "Farine & Co. Bakery. All rights reserved."} · Design: <a href="https://8b.com/" style={{ color: "inherit" }}>8B</a></span>
          <span><Link className="m-link" to="/privacy">Privacy</Link> · <Link className="m-link" to="/terms">Terms</Link></span>
        </div>
      </div>
    </footer>
  )
}

export default function StoreLayout() {
  const { pathname } = useLocation()
  const home = pathname === "/"
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2">Skip to content</a>
      <Navbar />
      {/* the homepage's first panel runs up under the floating bar; every other page starts below it */}
      <main id="main" className={cn("store-main flex-1 pb-10", !home && "pt-[84px]")}>
        {!home && <Announcement className="pb-2 pt-1" />}
        {!home && <ProfileBanner />}
        <Outlet />
      </main>
      <Footer />
      <CartDrawer />
      <SignupPrompt />
      <ScrollRestoration />
    </div>
  )
}
