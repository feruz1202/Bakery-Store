import { useEffect, useRef, useState } from "react"
import { Link, NavLink, Outlet, ScrollRestoration, useNavigate } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import { LayoutDashboard, ShoppingCart, Package, Tags, TicketPercent, Users, Star, Mail, UserCog, Settings, Menu, X, LogOut, Store, Wheat, FileBarChart, PanelsTopLeft } from "lucide-react"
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
      <Link to="/admin" className="flex items-center gap-2 px-5 py-5">
        <span className="grid size-9 place-items-center rounded-xl bg-honey/15"><Wheat className="size-5 text-honey" /></span>
        <span className="font-display text-lg text-honey">Farine <span className="text-white/60">Admin</span></span>
      </Link>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3" aria-label="Admin">
        {NAV.map(({ to, end, label, icon: Icon, badge }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => cn("flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition", isActive ? "bg-white/10 text-white" : "text-white/60 hover:bg-white/5 hover:text-white")}>
            <Icon className="size-4.5" />
            <span className="flex-1">{label}</span>
            {badge && counts.data?.[badge] > 0 && <span className="rounded-full bg-gold px-2 text-xs font-bold text-white">{counts.data[badge]}</span>}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-white/10 p-3">
        <Link to="/" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-white/60 hover:bg-white/5 hover:text-white"><Store className="size-4.5" />View store</Link>
        <button onClick={() => { logout(); navigate("/admin/login") }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-white/60 hover:bg-white/5 hover:text-white"><LogOut className="size-4.5" />Sign out</button>
      </div>
    </div>
  )

  return (
    <div className="min-h-dvh bg-[#f7f4ee]">
      <aside className="fixed inset-y-0 left-0 hidden w-64 bg-cocoa lg:block print:hidden">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 bg-cocoa animate-fade-in" onClick={(e) => e.target.closest("a") && setOpen(false)}>
            <button onClick={() => setOpen(false)} className="absolute right-3 top-5 text-white/70" aria-label="Close menu"><X className="size-5" /></button>
            {sidebar}
          </aside>
        </div>
      )}
      <div className="lg:pl-64 print:pl-0">
        <header className="sticky top-0 z-40 flex h-16 items-center gap-3 border-b border-line bg-white/90 px-4 backdrop-blur sm:px-6 print:hidden">
          <button className="grid size-10 place-items-center rounded-lg hover:bg-cream lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu className="size-5" /></button>
          <div className="ml-auto flex items-center gap-3">
            <Badge tone={user.role === "admin" ? "gold" : "blue"} className="capitalize">{user.role}</Badge>
            <span className="hidden text-sm font-medium sm:inline">{user.firstName} {user.lastName}</span>
            <span className="grid size-9 place-items-center rounded-full bg-cocoa text-sm font-bold text-honey">{user.firstName?.[0]}</span>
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
