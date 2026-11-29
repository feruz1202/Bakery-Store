import { useState } from "react"
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom"
import { useMutation } from "@tanstack/react-query"
import { Wheat, ShieldCheck } from "lucide-react"
import { useAuth } from "../../context/AuthContext"
import { useDocumentTitle } from "../../hooks/queries"
import { PasswordInput } from "../../pages/AuthPages"
import { safeNext } from "../../lib/orderFlow"
import { Button, Input, PageLoader } from "../../components/ui"

export default function AdminLogin() {
  useDocumentTitle("Admin login")
  const { login, logout, user, isStaff, ready } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = safeNext(params.get("next"), "/admin")
  const [form, setForm] = useState({ email: "", password: "" })
  const [denied, setDenied] = useState(false)

  const m = useMutation({
    mutationFn: () => login(form.email, form.password),
    onSuccess: (u) => {
      if (u.role === "customer") {
        logout()
        setDenied(true)
        return
      }
      navigate(next.startsWith("/admin") ? next : "/admin", { replace: true })
    },
  })

  if (!ready) return <PageLoader />
  if (user && isStaff && !m.isPending) return <Navigate to={next.startsWith("/admin") ? next : "/admin"} replace />

  return (
    <div className="grid min-h-dvh place-items-center bg-cocoa px-4 py-12">
      <div className="w-full max-w-sm rounded-3xl bg-paper p-8 shadow-2xl animate-fade-in">
        <div className="mb-8 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-cocoa"><Wheat className="size-7 text-honey" /></span>
          <h1 className="h-display mt-4 text-2xl">Farine Admin</h1>
          <p className="mt-1 text-sm text-muted">Sign in with your staff account</p>
        </div>
        {user && !isStaff && (
          <p className="mb-4 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">You're signed in as a customer ({user.email}). Sign in with a staff account to continue.</p>
        )}
        <form onSubmit={(e) => { e.preventDefault(); setDenied(false); m.mutate() }} className="space-y-4">
          <Input label="Email" type="email" autoComplete="username" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <PasswordInput autoComplete="current-password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          {(m.isError || denied) && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{denied ? "This account doesn't have admin access." : m.error.message}</p>}
          <Button type="submit" size="lg" className="w-full" loading={m.isPending}>Sign in</Button>
        </form>
        <p className="mt-6 flex items-center justify-center gap-1.5 text-xs text-muted"><ShieldCheck className="size-3.5" />Staff and admin accounts only</p>
        <p className="mt-4 text-center text-sm"><Link to="/" className="link">← Back to store</Link></p>
      </div>
    </div>
  )
}
