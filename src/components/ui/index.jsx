import { forwardRef, useEffect, useId, useRef } from "react"
import { Link } from "react-router-dom"
import { Loader2, Minus, Plus, Star, X, ChevronLeft, ChevronRight, ChevronDown, AlertTriangle } from "lucide-react"
import { cn, STATUS_META, PAYMENT_META } from "../../lib/format"

// ── Button ────────────────────────────────────────────────
const VARIANTS = {
  primary: "bg-cocoa text-white hover:bg-cocoa-700 shadow-sm",
  gold: "bg-honey text-cocoa hover:bg-crumb shadow-sm",
  outline: "border border-cocoa text-cocoa hover:bg-cocoa hover:text-white",
  ghost: "text-cocoa hover:bg-cream",
  soft: "bg-cream text-cocoa hover:bg-cream-dark",
  danger: "bg-red-600 text-white hover:bg-red-700",
  "danger-soft": "bg-red-50 text-red-700 hover:bg-red-100",
}
const SIZES = { sm: "h-9 px-3 text-sm gap-1.5", md: "h-11 px-5 text-sm gap-2", lg: "h-12 px-7 text-base gap-2", icon: "size-10 justify-center" }

export const Button = forwardRef(function Button(
  { variant = "primary", size = "md", loading, disabled, className, children, to, href, ...props },
  ref
) {
  const cls = cn(
    "inline-flex items-center justify-center rounded-xl font-semibold transition-[background-color,color,border-color,transform] duration-200 active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100 whitespace-nowrap",
    VARIANTS[variant],
    SIZES[size],
    className
  )
  if (to) return <Link ref={ref} to={to} className={cls} {...props}>{children}</Link>
  if (href) return <a ref={ref} href={href} className={cls} {...props}>{children}</a>
  return (
    <button ref={ref} disabled={disabled || loading} className={cls} {...props}>
      {loading && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  )
})

// ── Form fields ───────────────────────────────────────────
export function Field({ label, error, hint, children, className, required }) {
  return (
    <div className={className}>
      {label && (
        <span className="label">
          {label} {required && <span className="text-gold">*</span>}
        </span>
      )}
      {children}
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </div>
  )
}

export const Input = forwardRef(function Input({ label, error, hint, className, required, ...props }, ref) {
  const id = useId()
  return (
    <Field label={label && <label htmlFor={id}>{label}</label>} error={error} hint={hint} className={className} required={required}>
      <input ref={ref} id={id} required={required} aria-invalid={Boolean(error)} className={cn("input", error && "border-red-400")} {...props} />
    </Field>
  )
})

export const Textarea = forwardRef(function Textarea({ label, error, hint, className, required, ...props }, ref) {
  const id = useId()
  return (
    <Field label={label && <label htmlFor={id}>{label}</label>} error={error} hint={hint} className={className} required={required}>
      <textarea ref={ref} id={id} required={required} rows={4} className={cn("input resize-y", error && "border-red-400")} {...props} />
    </Field>
  )
})

export const Select = forwardRef(function Select({ label, error, hint, className, children, required, ...props }, ref) {
  const id = useId()
  return (
    <Field label={label && <label htmlFor={id}>{label}</label>} error={error} hint={hint} className={className} required={required}>
      <div className="relative">
        <select ref={ref} id={id} required={required} className={cn("input appearance-none pr-9", error && "border-red-400")} {...props}>
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
      </div>
    </Field>
  )
})

export function Toggle({ checked, onChange, label, description, disabled }) {
  return (
    <label className={cn("flex items-start gap-3", disabled ? "opacity-50" : "cursor-pointer")}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn("relative mt-0.5 inline-flex h-6 w-11 shrink-0 rounded-full transition", checked ? "bg-gold" : "bg-cream-dark")}
      >
        <span className={cn("absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow transition-transform", checked ? "translate-x-5" : "translate-x-0")} />
      </button>
      {(label || description) && (
        <span>
          <span className="block text-sm font-medium">{label}</span>
          {description && <span className="block text-xs text-muted">{description}</span>}
        </span>
      )}
    </label>
  )
}

// ── Feedback ──────────────────────────────────────────────
export const Spinner = ({ className }) => <Loader2 className={cn("size-6 animate-spin text-gold", className)} />

export const PageLoader = () => (
  <div className="grid min-h-[50vh] place-items-center">
    <Spinner className="size-8" />
  </div>
)

export const Skeleton = ({ className }) => <div className={cn("animate-pulse rounded-xl bg-cream", className)} />

export function EmptyState({ icon: Icon, title, children, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center animate-fade-in">
      {Icon && (
        <div className="mb-4 grid size-16 place-items-center rounded-full bg-cream">
          <Icon className="size-7 text-gold" />
        </div>
      )}
      <h3 className="h-display text-xl">{title}</h3>
      {children && <p className="mt-2 max-w-sm text-sm text-muted">{children}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}

export function ErrorState({ error, onRetry }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <AlertTriangle className="mb-3 size-8 text-red-500" />
      <p className="font-medium">Something went wrong</p>
      <p className="mt-1 max-w-sm text-sm text-muted">{error?.message || "Please try again."}</p>
      {onRetry && (
        <Button variant="soft" size="sm" className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  )
}

// ── Badges ────────────────────────────────────────────────
const TONES = {
  amber: "bg-amber-50 text-amber-800 ring-amber-200",
  blue: "bg-sky-50 text-sky-800 ring-sky-200",
  violet: "bg-violet-50 text-violet-800 ring-violet-200",
  teal: "bg-teal-50 text-teal-800 ring-teal-200",
  indigo: "bg-indigo-50 text-indigo-800 ring-indigo-200",
  green: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  red: "bg-red-50 text-red-700 ring-red-200",
  gray: "bg-gray-100 text-gray-700 ring-gray-200",
  gold: "bg-honey/25 text-cocoa ring-honey/50",
}
export const Badge = ({ tone = "gray", children, className }) => (
  <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset", TONES[tone], className)}>
    {children}
  </span>
)
export const StatusBadge = ({ status }) => {
  const m = STATUS_META[status] || { label: status, tone: "gray" }
  return <Badge tone={m.tone}>{m.label}</Badge>
}
export const PaymentBadge = ({ status }) => {
  const m = PAYMENT_META[status] || { label: status, tone: "gray" }
  return <Badge tone={m.tone}>{m.label}</Badge>
}

// ── Stars ─────────────────────────────────────────────────
export function Stars({ value = 0, size = "size-4", onChange, className }) {
  return (
    <div className={cn("flex items-center gap-0.5", className)} role={onChange ? "radiogroup" : "img"} aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => {
        const filled = value >= n - 0.25
        const star = <Star className={cn(size, filled ? "fill-gold text-gold" : "fill-transparent text-cream-dark")} />
        return onChange ? (
          <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => onChange(n)} className="transition-colors">
            {star}
          </button>
        ) : (
          <span key={n}>{star}</span>
        )
      })}
    </div>
  )
}

// ── Quantity stepper ──────────────────────────────────────
export function QtyStepper({ value, onChange, min = 1, max = 50, size = "md" }) {
  const s = size === "sm" ? "size-8" : "size-10"
  return (
    <div className="inline-flex items-center rounded-xl border border-line bg-white">
      <button type="button" aria-label="Decrease quantity" onClick={() => onChange(value - 1)} disabled={value <= min} className={cn(s, "grid place-items-center rounded-l-xl hover:bg-cream disabled:opacity-40")}>
        <Minus className="size-4" />
      </button>
      <span className="min-w-8 text-center text-sm font-semibold tabular-nums" aria-live="polite">{value}</span>
      <button type="button" aria-label="Increase quantity" onClick={() => onChange(value + 1)} disabled={value >= max} className={cn(s, "grid place-items-center rounded-r-xl hover:bg-cream disabled:opacity-40")}>
        <Plus className="size-4" />
      </button>
    </div>
  )
}

// ── Modal ─────────────────────────────────────────────────
export function Modal({ open, onClose, title, children, footer, size = "md" }) {
  const ref = useRef(null)
  // Keep the latest onClose without re-running the open/focus effect on every render
  // (otherwise typing in a field inside the modal loses focus after each keystroke)
  const closeRef = useRef(onClose)
  useEffect(() => {
    closeRef.current = onClose
  })
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement
    const onKey = (e) => e.key === "Escape" && closeRef.current?.()
    document.addEventListener("keydown", onKey)
    document.body.style.overflow = "hidden"
    ref.current?.focus()
    return () => {
      document.removeEventListener("keydown", onKey)
      document.body.style.overflow = ""
      prev?.focus?.()
    }
  }, [open])
  if (!open) return null
  const width = { sm: "max-w-md", md: "max-w-lg", lg: "max-w-2xl", xl: "max-w-4xl" }[size]
  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-cocoa/40 backdrop-blur-[2px] animate-fade-in" onClick={onClose} />
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={typeof title === "string" ? title : undefined} className={cn("relative flex max-h-[92vh] w-full flex-col rounded-t-2xl bg-white shadow-2xl outline-none animate-fade-in sm:rounded-2xl", width)}>
        <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4">
          <h2 className="h-display text-lg">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="grid size-9 place-items-center rounded-lg hover:bg-cream">
            <X className="size-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-line px-5 py-3">{footer}</div>}
      </div>
    </div>
  )
}

export function ConfirmDialog({ open, onClose, onConfirm, title, children, confirmLabel = "Confirm", danger, loading }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant={danger ? "danger" : "primary"} loading={loading} onClick={onConfirm}>{confirmLabel}</Button>
        </>
      }
    >
      <div className="text-sm text-muted">{children}</div>
    </Modal>
  )
}

// ── Pagination ────────────────────────────────────────────
export function Pagination({ page, pages, onChange }) {
  if (!pages || pages <= 1) return null
  const nums = []
  for (let i = Math.max(1, page - 2); i <= Math.min(pages, page + 2); i++) nums.push(i)
  const btn = "grid size-9 place-items-center rounded-lg text-sm font-medium transition"
  return (
    <nav className="flex items-center justify-center gap-1" aria-label="Pagination">
      <button className={cn(btn, "hover:bg-cream disabled:opacity-40")} disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page">
        <ChevronLeft className="size-4" />
      </button>
      {nums[0] > 1 && <span className="px-1 text-muted">…</span>}
      {nums.map((n) => (
        <button key={n} onClick={() => onChange(n)} aria-current={n === page ? "page" : undefined} className={cn(btn, n === page ? "bg-cocoa text-white" : "hover:bg-cream")}>
          {n}
        </button>
      ))}
      {nums.at(-1) < pages && <span className="px-1 text-muted">…</span>}
      <button className={cn(btn, "hover:bg-cream disabled:opacity-40")} disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Next page">
        <ChevronRight className="size-4" />
      </button>
    </nav>
  )
}

export function Price({ value, compareAt, className }) {
  const fmt = (n) => `${Math.round(n).toLocaleString("en-US").replace(/,/g, " ")}`
  return (
    <span className={cn("inline-flex items-baseline gap-2", className)}>
      <span className="font-semibold tabular-nums">{fmt(value)} <span className="text-[0.8em] font-medium">so'm</span></span>
      {compareAt > value && <span className="text-[0.85em] text-muted line-through tabular-nums">{fmt(compareAt)}</span>}
    </span>
  )
}
