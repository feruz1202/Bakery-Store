import { useLayoutEffect, useRef, useState } from "react"
import { useCountUp } from "../../lib/motion"
import { Search, Upload, X, Loader2, TrendingUp, TrendingDown, ImagePlus, FileSpreadsheet, FileText, FileDown, ChevronDown } from "lucide-react"
import { api, download, imageUrl } from "../../lib/api"
import { useToast } from "../../context/ToastContext"
import { cn } from "../../lib/format"

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="h-display text-[clamp(2rem,3vw+0.5rem,3.25rem)]">{title}</h1>
        {subtitle && <p className="note mt-2 text-[15px]">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

export function SearchInput({ value, onChange, placeholder = "Search…", className }) {
  return (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="input h-10 pl-9" />
      {value && <button onClick={() => onChange("")} aria-label="Clear" className="absolute right-3 top-1/2 -translate-y-1/2 text-muted"><X className="size-4" /></button>}
    </div>
  )
}

// Tabs with a cyan pill that slides to the chosen option
export function Tabs({ value, onChange, options }) {
  const wrap = useRef(null)
  const [pill, setPill] = useState(null)
  useLayoutEffect(() => {
    const el = wrap.current?.querySelector('[aria-pressed="true"]')
    setPill(el ? { left: el.offsetLeft, width: el.offsetWidth } : null)
  }, [value, options.length])
  return (
    <div ref={wrap} className="scrollbar-none relative flex gap-1 overflow-x-auto rounded-full bg-cream-dark p-1">
      {pill && <span aria-hidden="true" className="absolute inset-y-1 rounded-full bg-cyan transition-[left,width] duration-400 ease-[var(--ease-spring)]" style={pill} />}
      {options.map((o) => (
        <button key={o.value} onClick={() => onChange(o.value)} aria-pressed={value === o.value} className="relative flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 font-display text-sm font-bold text-cocoa transition-[scale] active:scale-95">
          {o.label}
          {o.count > 0 && <span className="rounded-full bg-cocoa px-1.5 text-[11px] font-bold text-white">{o.count}</span>}
        </button>
      ))}
    </div>
  )
}

/** "6 260 000 so'm" counts up from the previous figure; non-numeric values show as they are. */
function CountUp({ value }) {
  const m = String(value ?? "").match(/^(\D*)(\d[\d\s,]*)(.*)$/)
  const n = m ? Number(m[2].replace(/\D/g, "")) : 0
  const shown = useCountUp(n)
  if (!m) return value
  return <>{m[1]}{shown.toLocaleString("en-US").replace(/,/g, " ")}{m[2].match(/\s$/) ? " " : ""}{m[3]}</>
}

export function StatCard({ label, value, change, hint }) {
  const up = change > 0
  return (
    <div className="stat-card rounded-[18px] p-5 shadow-[var(--shadow-card)]">
      <p className="font-hand text-[15px] font-medium text-violet">{label}</p>
      <p className="mt-2 font-display text-[clamp(1.45rem,1.3vw+0.8rem,2rem)] font-extrabold leading-none tracking-[-0.03em] tabular-nums"><CountUp value={value} /></p>
      {change != null ? (
        <p className={cn("mt-1 flex items-center gap-1 text-xs font-medium", change === 0 ? "text-ink-2" : up ? "text-[#0b5a3a]" : "text-[#9b1219]")}>
          {change !== 0 && (up ? <TrendingUp className="size-3.5" /> : <TrendingDown className="size-3.5" />)}
          {change > 0 && "+"}{change}% <span className="font-normal text-ink-2">vs previous period</span>
        </p>
      ) : hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </div>
  )
}

export function Table({ children, className }) {
  return (
    <div className={cn("card overflow-hidden", className)}>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">{children}</table>
      </div>
    </div>
  )
}
export const Th = ({ children, className }) => <th className={cn("whitespace-nowrap border-b-2 border-cocoa bg-honey px-4 py-3 font-display text-sm font-bold text-cocoa", className)}>{children}</th>
export const Td = ({ children, className, ...p }) => <td className={cn("border-b border-line px-4 py-3 align-middle", className)} {...p}>{children}</td>

export function TableSkeleton({ rows = 6, cols = 5 }) {
  return (
    <tbody>
      {Array.from({ length: rows }).map((_, r) => (
        <tr key={r}>{Array.from({ length: cols }).map((_, c) => <Td key={c}><div className="h-4 animate-pulse rounded bg-cream" /></Td>)}</tr>
      ))}
    </tbody>
  )
}

/** Upload an image to the API (Cloudinary or local) and return its URL */
export function ImageUploader({ value, onChange, label = "Image", compact }) {
  const toast = useToast()
  const input = useRef(null)
  const [busy, setBusy] = useState(false)
  const [drag, setDrag] = useState(false)

  const upload = async (file) => {
    if (!file) return
    if (!/^image\/(jpeg|png|webp|avif)$/.test(file.type)) return toast.error("Please choose a JPG, PNG, WEBP or AVIF image")
    if (file.size > 5 * 1024 * 1024) return toast.error("Image must be 5 MB or smaller")
    const fd = new FormData()
    fd.append("image", file)
    setBusy(true)
    try {
      const res = await api("/admin/upload", { method: "POST", body: fd, timeout: 60000 })
      onChange(res.url)
    } catch (e) {
      toast.error(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      {label && <p className="label">{label}</p>}
      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); upload(e.dataTransfer.files[0]) }}
        className={cn("relative overflow-hidden rounded-2xl border-2 border-dashed transition", drag ? "border-cocoa bg-cyan-pale" : "border-line", compact ? "size-24" : "aspect-[4/3]")}
      >
        {value ? (
          <>
            <img src={imageUrl(value)} alt="" className="size-full object-cover" />
            <div className="absolute inset-x-2 bottom-2 flex gap-2">
              <button type="button" onClick={() => input.current?.click()} className="flex-1 rounded-lg bg-white px-2 py-1.5 text-xs font-semibold shadow hover:bg-white">{compact ? <Upload className="mx-auto size-3.5" /> : "Replace"}</button>
              <button type="button" onClick={() => onChange("")} aria-label="Remove image" className="rounded-lg bg-white/90 px-2 py-1.5 text-red-600 shadow hover:bg-white"><X className="size-3.5" /></button>
            </div>
          </>
        ) : (
          <button type="button" onClick={() => input.current?.click()} className="flex size-full flex-col items-center justify-center gap-2 text-sm text-muted hover:bg-cream/40">
            <ImagePlus className="size-6" />
            {!compact && <span><span className="font-semibold text-cocoa">Click to upload</span> or drag & drop</span>}
            {!compact && <span className="text-xs">JPG, PNG, WEBP · max 5 MB</span>}
          </button>
        )}
        {busy && <div className="absolute inset-0 grid place-items-center bg-white/70"><Loader2 className="size-6 animate-spin text-gold" /></div>}
      </div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="hidden" onChange={(e) => { upload(e.target.files[0]); e.target.value = "" }} />
    </div>
  )
}

export function TagInput({ label, value = [], onChange, placeholder }) {
  const [text, setText] = useState("")
  const add = () => {
    const parts = text.split(",").map((s) => s.trim()).filter(Boolean)
    if (parts.length) onChange([...new Set([...value, ...parts])])
    setText("")
  }
  return (
    <div>
      {label && <p className="label">{label}</p>}
      <div className="input flex min-h-11 flex-wrap items-center gap-1.5 py-1.5">
        {value.map((t) => (
          <span key={t} className="inline-flex items-center gap-1 rounded-lg bg-cream px-2 py-0.5 text-xs font-medium">
            {t}
            <button type="button" onClick={() => onChange(value.filter((x) => x !== t))} aria-label={`Remove ${t}`}><X className="size-3" /></button>
          </span>
        ))}
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add() }
            if (e.key === "Backspace" && !text && value.length) onChange(value.slice(0, -1))
          }}
          onBlur={add}
          placeholder={value.length ? "" : placeholder}
          className="min-w-24 flex-1 bg-transparent py-1 text-sm outline-none"
        />
      </div>
      <p className="mt-1 text-xs text-muted">Press Enter or comma to add</p>
    </div>
  )
}

/** Excel / CSV / PDF download buttons for a report endpoint */
export function ExportMenu({ path, params = {}, name = "report", label = "Export", align = "right" }) {
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(null)
  const today = new Date().toLocaleDateString("en-CA")
  const get = async (format) => {
    setBusy(format)
    try {
      await download(path, { ...params, format }, `${name}-${today}.${format}`)
      setOpen(false)
    } catch (e) {
      toast.error(e.message)
    } finally {
      setBusy(null)
    }
  }
  const items = [
    { format: "xlsx", label: "Excel (.xlsx)", hint: "Formatted workbook, one sheet per table", icon: FileSpreadsheet, color: "text-emerald-700" },
    { format: "csv", label: "CSV", hint: "Plain table for any spreadsheet app", icon: FileDown, color: "text-sky-700" },
    { format: "pdf", label: "PDF", hint: "Print-ready report with summary", icon: FileText, color: "text-red-700" },
  ]
  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-cream px-3 text-sm font-semibold text-cocoa hover:bg-cream-dark" aria-expanded={open}>
        <FileDown className="size-4" />{label}<ChevronDown className="size-3.5" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className={cn("absolute z-40 mt-2 w-72 rounded-2xl border border-line bg-white p-1.5 shadow-xl", align === "right" ? "right-0" : "left-0")}>
            {items.map(({ format, label, hint, icon: Icon, color }) => (
              <button key={format} type="button" disabled={Boolean(busy)} onClick={() => get(format)} className="flex w-full items-center gap-3 rounded-xl p-2.5 text-left hover:bg-cream disabled:opacity-60">
                <span className="grid size-9 place-items-center rounded-lg bg-cream">{busy === format ? <Loader2 className="size-4 animate-spin" /> : <Icon className={cn("size-4.5", color)} />}</span>
                <span><span className="block text-sm font-semibold">{label}</span><span className="block text-xs text-muted">{hint}</span></span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

/** Sticky bar shown while rows are selected */
export function BulkBar({ count, onClear, children }) {
  if (!count) return null
  return (
    <div className="sticky top-16 z-30 mb-3 flex flex-wrap items-center gap-2 rounded-2xl bg-cocoa px-4 py-2.5 text-sm text-white shadow-lg animate-fade-in">
      <span className="font-semibold">{count} selected</span>
      <button type="button" onClick={onClear} className="text-white/60 underline hover:text-white">Clear</button>
      <div className="ml-auto flex flex-wrap items-center gap-2">{children}</div>
    </div>
  )
}

/** Checkbox styled for tables */
export const Check = ({ checked, onChange, label, indeterminate }) => (
  <input
    type="checkbox"
    aria-label={label}
    checked={checked}
    ref={(el) => el && (el.indeterminate = Boolean(indeterminate))}
    onChange={(e) => onChange(e.target.checked)}
    onClick={(e) => e.stopPropagation()}
    className="size-4 cursor-pointer accent-honey"
  />
)
