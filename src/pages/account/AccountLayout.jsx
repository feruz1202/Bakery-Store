import { NavLink, Outlet } from "react-router-dom"
import { User, Package, Heart, MapPin, CreditCard } from "lucide-react"
import { useAuth } from "../../context/AuthContext"
import { cn } from "../../lib/format"
import { ProfileProgress } from "../../components/nudges/ProfileProgress"

const TABS = [
  { to: "/account", end: true, label: "Profile", icon: User },
  { to: "/account/orders", label: "Orders", icon: Package },
  { to: "/account/wishlist", label: "Wishlist", icon: Heart },
  { to: "/account/addresses", label: "Addresses", icon: MapPin },
  { to: "/account/cards", label: "Cards", icon: CreditCard },
]

export default function AccountLayout() {
  const { user } = useAuth()
  return (
    <div className="container-page py-10">
      <h1 className="h-display text-display-s">Hello, {user?.firstName}</h1>
      <ProfileProgress className="mt-6" />
      <div className="mt-8 grid gap-8 lg:grid-cols-[220px_1fr]">
        <nav className="scrollbar-none -mx-4 flex gap-1 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:px-0" aria-label="Account">
          {TABS.map(({ to, end, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => cn("flex shrink-0 items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-medium transition", isActive ? "bg-cocoa text-white" : "hover:bg-cyan")}>
              <Icon className="size-4" />{label}
            </NavLink>
          ))}
        </nav>
        <div className="min-w-0"><Outlet /></div>
      </div>
    </div>
  )
}
