import { useEffect, useRef, useState } from "react"
import { Link, NavLink, Outlet, ScrollRestoration, useNavigate } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import { LayoutDashboard, ShoppingCart, Package, Tags, TicketPercent, Users, Star, Mail, UserCog, Settings, Menu, X, LogOut, Store, FileBarChart, PanelsTopLeft } from "lucide-react"
import { Mark } from "../components/layout/StoreLayout"
import { api } from "../lib/api"
import { useAuth } from "../context/AuthContext"
import { useToast } from "../context/ToastContext"
import { cn } from "../lib/format"
import { Badge } from "../components/ui"

const NAV = [
  { to: "/admin", end: true, label: "Dashboard", icon: LayoutDashboard },
  { to: "/admin/orders", label: "Orders", icon: ShoppingCart, badge: "pendingOrders" },
  { to: "/admin/products", label: "Products", icon: Package },
  { to: "/admin/reports", label: "Reports", icon: FileBarChart },
  { to: "/admin/categories", label: "Categories", icon: Tags },
  { to: "/admin/coupons", label: "Coupons", icon: TicketPercent },
  { to: "/admin/customers", label: "Customers", icon: Users },
  { to: "/admin/reviews", label: "Reviews", icon: Star },
  { to: "/admin/messages", label: "Messages", icon: Mail, badge: "newMessages" },
  { to: "/admin/staff", label: "Staff & logins", icon: UserCog },
  { to: "/admin/content", label: "Website", icon: PanelsTopLeft },
  { to: "/admin/settings", label: "Settings", icon: Settings },
]

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const lastPending = useRef(null)

  // Poll badge counts; announce new orders while the dashboard is open
  const counts = useQuery({
    queryKey: ["admin", "counts"],
    queryFn: () => api("/admin/counts"),
    refetchInterval: 30_000,
    refetchIntervalInBackground: true,
  })
  useEffect(() => {
    const n = counts.data?.pendingOrders
    if (n == null) return
    if (lastPending.current != null && n > lastPending.current) {
      toast.success(`New order received (${n} pending)`, { action: { label: "View", onClick: () => navigate("/admin/orders?status=pending") }, duration: 8000 })
    }
    lastPending.current = n
    document.title = n ? `(${n}) Admin · Farine & Co.` : "Admin · Farine & Co."
  }, [counts.data?.pendingOrders]) // eslint-disable-line react-hooks/exhaustive-deps

  const sidebar = (
    <div className="flex h-full flex-col">
      {/* the template's logo tab on the violet footer ground */}
      <Link to="/admin" className="nav__logo m-4 self-start !bg-honey">
        <Mark className="size-[34px]" />
        <span className="nav__word !text-[24px]">Farine</span><span className="nav__sub">Admin<br />desk</span>
      </Link>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3" aria-label="Admin">
        {NAV.map(({ to, end, label, icon: Icon, badge }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => cn("flex items-center gap-3 rounded-full px-3.5 py-2 font-display text-[15px] font-bold transition-colors", isActive ? "bg-cyan text-cocoa" : "text-white/80 hover:bg-white/10 hover:text-white")}>
            <Icon className="size-4.5" />
            <span className="flex-1">{label}</span>
            {badge && counts.data?.[badge] > 0 && <span className="rounded-full bg-honey px-2 text-xs font-bold text-cocoa">{counts.data[badge]}</span>}
          </NavLink>
        ))}
      </nav>
      <div className="border-t-2 border-white/15 p-3">
        <Link to="/" className="flex items-center gap-3 rounded-full px-3.5 py-2 font-display text-[15px] font-bold text-white/80 hover:bg-white/10 hover:text-white"><Store className="size-4.5" />View store</Link>
        <button onClick={() => { logout(); navigate("/admin/login") }} className="flex w-full items-center gap-3 rounded-full px-3.5 py-2 font-display text-[15px] font-bold text-white/80 hover:bg-white/10 hover:text-white"><LogOut className="size-4.5" />Sign out</button>
      </div>
    </div>
  )

  return (
    <div className="min-h-dvh bg-white">
      <aside className="fixed inset-y-2 left-2 hidden w-64 overflow-hidden rounded-[var(--radius-1)] bg-violet lg:block print:hidden">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 rounded-r-[var(--radius-1)] bg-violet animate-fade-in" onClick={(e) => e.target.closest("a") && setOpen(false)}>
            <button onClick={() => setOpen(false)} className="absolute right-3 top-5 text-white/70" aria-label="Close menu"><X className="size-5" /></button>
            {sidebar}
          </aside>
        </div>
      )}
      <div className="lg:pl-[17rem] print:pl-0">
        <header className="sticky top-0 z-40 flex h-16 items-center gap-3 bg-white/90 px-4 backdrop-blur sm:px-6 print:hidden">
          <button className="grid size-10 place-items-center rounded-lg hover:bg-cream lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu className="size-5" /></button>
          <div className="ml-auto flex items-center gap-3">
            <Badge tone={user.role === "admin" ? "gold" : "blue"} className="capitalize">{user.role}</Badge>
            <span className="hidden text-sm font-medium sm:inline">{user.firstName} {user.lastName}</span>
            <span className="grid size-9 place-items-center rounded-full bg-cocoa font-display text-sm font-bold text-honey">{user.firstName?.[0]}</span>
          </div>
        </header>
        <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
      <ScrollRestoration />
    </div>
  )
}
