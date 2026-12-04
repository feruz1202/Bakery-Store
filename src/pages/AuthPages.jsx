import { useState } from "react"
import { Link, Navigate, useNavigate, useParams, useSearchParams } from "react-router-dom"
import { useMutation } from "@tanstack/react-query"
import { Eye, EyeOff, MailCheck } from "lucide-react"
import { api } from "../lib/api"
import { useAuth } from "../context/AuthContext"
import { useToast } from "../context/ToastContext"
import { useDocumentTitle } from "../hooks/queries"
import { Logo } from "../components/layout/StoreLayout"
import { Button, Input } from "../components/ui"
import { cn } from "../lib/format"
import { safeNext } from "../lib/orderFlow"


export function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="grid gap-6 px-3 lg:min-h-[calc(100dvh-7rem)] lg:grid-cols-2">
      {/* the template's pink panel with a tilted photo card and a handwritten line */}
      <div className="relative hidden overflow-hidden rounded-[var(--radius-1)] bg-pink lg:grid lg:place-items-center">
        <figure className="w-[min(380px,70%)] rotate-[-4deg] rounded-[18px] bg-honey p-2.5 pb-5 shadow-[var(--shadow-lift)]">
          <img src="/about-photo.jpg" alt="" className="aspect-[4/5] w-full rounded-[10px] object-cover" />
          <blockquote className="mt-4 px-2 font-display text-2xl font-extrabold leading-[1.05] tracking-[-0.02em]">“Good bread is the most fundamentally satisfying of all foods.”</blockquote>
          <figcaption className="note mt-2 px-2">James Beard</figcaption>
        </figure>
      </div>
      <div className="flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm animate-fade-in">
          <div className="mb-8 lg:hidden"><Logo /></div>
          <h1 className="h-display text-[clamp(2.2rem,4vw,3.2rem)]">{title}</h1>
          {subtitle && <p className="mt-2 text-sm text-muted">{subtitle}</p>}
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-8 text-center text-sm text-muted">{footer}</div>}
        </div>
      </div>
    </div>
  )
}

export function PasswordInput({ label = "Password", ...props }) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <Input label={label} type={show ? "text" : "password"} {...props} />
      <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-[34px] text-muted hover:text-cocoa" aria-label={show ? "Hide password" : "Show password"}>
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  )
}

const strength = (p) => {
  let s = 0
  if (p.length >= 8) s++
  if (p.length >= 12) s++
  if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++
  if (/\d/.test(p)) s++
  if (/[^A-Za-z0-9]/.test(p)) s++
  return Math.min(4, s)
}
export function StrengthMeter({ password }) {
  if (!password) return null
  const s = strength(password)
  const labels = ["Too weak", "Weak", "Okay", "Good", "Strong"]
  const colors = ["bg-red-400", "bg-red-400", "bg-amber-400", "bg-emerald-400", "bg-emerald-600"]
  return (
    <div className="mt-2">
      <div className="flex gap-1">{[0, 1, 2, 3].map((i) => <span key={i} className={cn("h-1 flex-1 rounded-full", i < s ? colors[s] : "bg-cream-dark")} />)}</div>
      <p className="mt-1 text-xs text-muted">{labels[s]} · at least 8 characters with a letter and a number</p>
    </div>
  )
}

const fieldErrors = (err) => Object.fromEntries((err?.details || []).map((d) => [d.field, d.message]))

export function LoginPage() {
  useDocumentTitle("Log in")
  const { login, user } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = safeNext(params.get("next"))
  const [form, setForm] = useState({ email: "", password: "" })
  const m = useMutation({
    mutationFn: () => login(form.email, form.password),
    onSuccess: (u) => navigate(next !== "/" ? next : u.role !== "customer" ? "/admin" : "/", { replace: true }),
  })
  if (user && !m.isPending && !m.isSuccess) return <Navigate to={next} replace />

  return (
    <AuthShell title="Welcome back" subtitle="Log in to track orders and check out faster." footer={<>New to Farine & Co.? <Link to={`/register${params.get("next") ? `?next=${encodeURIComponent(next)}` : ""}`} className="link">Create an account</Link></>}>
      <form onSubmit={(e) => { e.preventDefault(); m.mutate() }} className="space-y-4">
        <Input label="Email" type="email" autoComplete="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <PasswordInput autoComplete="current-password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <div className="text-right"><Link to="/forgot-password" className="link text-sm">Forgot password?</Link></div>
        {m.isError && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{m.error.message}</p>}
        <Button type="submit" size="lg" className="w-full" loading={m.isPending}>Log in</Button>
      </form>
    </AuthShell>
  )
}

export function RegisterPage() {
  useDocumentTitle("Create account")
  const { register, user } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = safeNext(params.get("next"))
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", phone: "", password: "" })
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const m = useMutation({
    mutationFn: () => register(form),
    onSuccess: (u) => {
      toast.success(`Welcome to Farine & Co., ${u.firstName}`)
      navigate(next, { replace: true })
    },
  })
  if (user && !m.isPending && !m.isSuccess) return <Navigate to={next} replace />
  const errs = fieldErrors(m.error)

  return (
    <AuthShell title="Create your account" subtitle="Save addresses, track orders and keep a wishlist." footer={<>Already have an account? <Link to="/login" className="link">Log in</Link></>}>
      <form onSubmit={(e) => { e.preventDefault(); m.mutate() }} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Input label="First name" autoComplete="given-name" required value={form.firstName} onChange={set("firstName")} error={errs.firstName} />
          <Input label="Last name" autoComplete="family-name" required value={form.lastName} onChange={set("lastName")} error={errs.lastName} />
        </div>
        <Input label="Email" type="email" autoComplete="email" required value={form.email} onChange={set("email")} error={errs.email} />
        <Input label="Phone (optional)" type="tel" autoComplete="tel" placeholder="+998 90 123 45 67" value={form.phone} onChange={set("phone")} error={errs.phone} />
        <div>
          <PasswordInput autoComplete="new-password" required value={form.password} onChange={set("password")} error={errs.password} />
          <StrengthMeter password={form.password} />
        </div>
        {m.isError && !Object.keys(errs).length && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{m.error.message}</p>}
        <Button type="submit" size="lg" className="w-full" loading={m.isPending}>Create account</Button>
        <p className="text-center text-xs text-muted">By signing up you agree to our <Link to="/terms" className="underline">Terms</Link> and <Link to="/privacy" className="underline">Privacy Policy</Link>.</p>
      </form>
    </AuthShell>
  )
}

export function ForgotPasswordPage() {
  useDocumentTitle("Forgot password")
  const [email, setEmail] = useState("")
  const m = useMutation({ mutationFn: () => api("/auth/forgot-password", { method: "POST", body: { email } }) })
  return (
    <AuthShell title="Reset your password" subtitle="Enter your email and we'll send you a link to choose a new password." footer={<Link to="/login" className="link">← Back to log in</Link>}>
      {m.isSuccess ? (
        <div className="rounded-2xl bg-emerald-50 p-5 text-sm text-emerald-900">
          <MailCheck className="mb-2 size-6" />
          {m.data.message} The link expires in 30 minutes. If it hasn’t arrived in a few minutes, check your spam folder.
        </div>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); m.mutate() }} className="space-y-4">
          <Input label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          {m.isError && <p className="text-sm text-red-600">{m.error.message}</p>}
          <Button type="submit" size="lg" className="w-full" loading={m.isPending}>Send reset link</Button>
        </form>
      )}
    </AuthShell>
  )
}

export function ResetPasswordPage() {
  useDocumentTitle("Choose a new password")
  const { token } = useParams()
  const { applySession } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const m = useMutation({
    mutationFn: () => api("/auth/reset-password", { method: "POST", body: { token, password } }),
    onSuccess: (d) => {
      applySession(d)
      toast.success("Password updated — you're signed in")
      navigate("/account", { replace: true })
    },
  })
  const mismatch = confirm && password !== confirm
  return (
    <AuthShell title="Choose a new password" footer={<Link to="/forgot-password" className="link">Request a new link</Link>}>
      <form onSubmit={(e) => { e.preventDefault(); if (!mismatch) m.mutate() }} className="space-y-4">
        <div>
          <PasswordInput label="New password" autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          <StrengthMeter password={password} />
        </div>
        <PasswordInput label="Confirm password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} error={mismatch ? "Passwords don't match" : undefined} />
        {m.isError && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{m.error.message}</p>}
        <Button type="submit" size="lg" className="w-full" loading={m.isPending} disabled={mismatch}>Update password</Button>
      </form>
    </AuthShell>
  )
}
