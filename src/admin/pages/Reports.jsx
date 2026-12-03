import { useState } from "react"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { BarChart3, Boxes, Users, FileSpreadsheet, FileText, FileDown, Loader2 } from "lucide-react"
import { api, download } from "../../lib/api"
import { useToast } from "../../context/ToastContext"
import { useDocumentTitle, useSettings } from "../../hooks/queries"
import { cn, STATUS_META } from "../../lib/format"
import { PageHeader, Table, Td, Th } from "../components/shared"
import { ErrorState, Select, Skeleton } from "../../components/ui"

const TYPES = [
  { id: "sales", label: "Sales", icon: BarChart3, text: "Revenue, orders, daily breakdown, payments, best sellers and every order." },
  { id: "products", label: "Products & inventory", icon: Boxes, text: "Stock levels, stock value, low / sold-out items and sales per product." },
  { id: "customers", label: "Customers", icon: Users, text: "Who ordered, how often and how much they spent — accounts and guests." },
]

const addDays = (iso, n) => {
  const d = new Date(`${iso}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
const presets = (today) => {
  const [y, m] = today.split("-").map(Number)
  const monthStart = `${today.slice(0, 7)}-01`
  const lastMonthEnd = addDays(monthStart, -1)
  return [
    { id: "today", label: "Today", from: today, to: today },
    { id: "yesterday", label: "Yesterday", from: addDays(today, -1), to: addDays(today, -1) },
    { id: "7", label: "Last 7 days", from: addDays(today, -6), to: today },
    { id: "30", label: "Last 30 days", from: addDays(today, -29), to: today },
    { id: "month", label: "This month", from: monthStart, to: today },
    { id: "lastmonth", label: "Last month", from: `${lastMonthEnd.slice(0, 7)}-01`, to: lastMonthEnd },
    { id: "year", label: `This year`, from: `${y}-01-01`, to: today, m },
    { id: "all", label: "All time" },
    { id: "custom", label: "Custom…" },
  ]
}

const FORMATS = [
  { format: "pdf", label: "PDF report", hint: "Neat, print-ready summary + tables", icon: FileText, tone: "bg-red-50 text-red-700" },
  { format: "xlsx", label: "Excel workbook", hint: "Formatted .xlsx, one sheet per table", icon: FileSpreadsheet, tone: "bg-emerald-50 text-emerald-700" },
  { format: "csv", label: "CSV file", hint: "Detailed rows for any spreadsheet", icon: FileDown, tone: "bg-sky-50 text-sky-700" },
]

const cell = (c, r) => {
  const v = r[c.key]
  if (v == null || v === "") return ""
  if ((c.type === "money" || c.type === "int") && typeof v === "number") return Math.round(v).toLocaleString("en-US").replace(/,/g, " ")
  return String(v)
}

function SectionTable({ sec, limit }) {
  const rows = limit ? sec.rows.slice(0, limit) : sec.rows
  return (
    <div className="min-w-0">
      <h3 className="mb-2 font-semibold">{sec.title}</h3>
      {sec.rows.length === 0 ? (
        <p className="card p-5 text-sm text-muted">{sec.empty}</p>
      ) : (
        <Table>
          <thead>
            <tr>{sec.columns.map((c) => <Th key={c.key} className={c.align === "right" ? "text-right" : c.align === "center" ? "text-center" : ""}>{c.label}{c.type === "money" && ", so'm"}</Th>)}</tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="hover:bg-cream/30">
                {sec.columns.map((c) => (
                  <Td key={c.key} className={cn("whitespace-pre-line text-sm", c.align === "right" && "text-right tabular-nums", c.align === "center" && "text-center", c.mono && "font-mono text-xs font-semibold", c.small && "text-xs")}>
                    {c.statusColor && r._status ? <span className="inline-flex items-center gap-1.5"><span className={cn("size-2 rounded-full", { amber: "bg-amber-500", blue: "bg-sky-600", violet: "bg-violet-600", teal: "bg-teal-600", indigo: "bg-indigo-600", green: "bg-emerald-600", red: "bg-red-600", gray: "bg-gray-400" }[STATUS_META[r._status]?.tone] || "bg-gray-400")} />{cell(c, r)}</span> : cell(c, r)}
                  </Td>
                ))}
              </tr>
            ))}
            {sec.totals && !limit && (
              <tr className="bg-cream/60 font-semibold">{sec.columns.map((c) => <Td key={c.key} className={c.align === "right" ? "text-right tabular-nums" : ""}>{cell(c, sec.totals)}</Td>)}</tr>
            )}
          </tbody>
        </Table>
      )}
      {limit && sec.rows.length > limit && <p className="mt-2 text-xs text-muted">Showing {limit} of {sec.rows.length} rows — download for the full list.</p>}
    </div>
  )
}

export default function Reports() {
  useDocumentTitle("Reports")
  const toast = useToast()
  const { data: settings } = useSettings()
  const today = settings?.storeToday || new Date().toLocaleDateString("en-CA")
  const [type, setType] = useState("sales")
  const [preset, setPreset] = useState("30")
  const [custom, setCustom] = useState({ from: addDays(today, -6), to: today })
  const [status, setStatus] = useState("all")
  const [payment, setPayment] = useState("all")
  const [busy, setBusy] = useState(null)

  const p = presets(today).find((x) => x.id === preset)
  const range = preset === "custom" ? custom : preset === "all" ? { period: "all" } : { from: p.from, to: p.to }
  const params = { ...range, ...(type === "sales" ? { status, payment } : {}) }

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ["admin", "report", type, params],
    queryFn: () => api(`/admin/reports/${type}`, { params }),
    placeholderData: keepPreviousData,
  })
  const report = data?.report

  const get = async (format) => {
    setBusy(format)
    try {
      await download(`/admin/reports/${type}`, { ...params, format }, `${type}-report-${today}.${format}`)
    } catch (e) {
      toast.error(e.message)
    } finally {
      setBusy(null)
    }
  }

  return (
    <>
      <PageHeader title="Reports" subtitle="Pick a report and a period, preview it, then download it as PDF, Excel or CSV." />

      <div className="grid gap-3 md:grid-cols-3">
        {TYPES.map(({ id, label, icon: Icon, text }) => (
          <button key={id} onClick={() => setType(id)} className={cn("card flex gap-4 p-5 text-left transition", type === id ? "ring-2 ring-gold" : "hover:shadow-md")}>
            <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl", type === id ? "bg-gold text-white" : "bg-honey/20")}><Icon className="size-5" /></span>
            <span><span className="block font-semibold">{label}</span><span className="mt-0.5 block text-xs leading-relaxed text-muted">{text}</span></span>
          </button>
        ))}
      </div>

      <div className="card mt-6 space-y-4 p-5">
        <div>
          <p className="label">Period</p>
          <div className="flex flex-wrap gap-2">
            {presets(today).map((x) => (
              <button key={x.id} onClick={() => setPreset(x.id)} className={cn("rounded-full px-3.5 py-1.5 text-sm font-medium transition", preset === x.id ? "bg-cocoa text-white" : "bg-cream hover:bg-cream-dark")}>{x.label}</button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          {preset === "custom" && (
            <>
              <label className="text-xs text-muted">From<input type="date" value={custom.from} max={custom.to} onChange={(e) => setCustom({ ...custom, from: e.target.value })} className="input mt-1 h-10" /></label>
              <label className="text-xs text-muted">To<input type="date" value={custom.to} min={custom.from} onChange={(e) => setCustom({ ...custom, to: e.target.value })} className="input mt-1 h-10" /></label>
            </>
          )}
          {type === "sales" && (
            <>
              <Select className="w-48" label="Order status" value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="all">All statuses</option>
                {Object.entries(STATUS_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </Select>
              <Select className="w-40" label="Payment" value={payment} onChange={(e) => setPayment(e.target.value)}>
                <option value="all">All</option><option value="paid">Paid</option><option value="pending">Unpaid</option><option value="refunded">Refunded</option>
              </Select>
            </>
          )}
        </div>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {FORMATS.map(({ format, label, hint, icon: Icon, tone }) => (
          <button key={format} onClick={() => get(format)} disabled={Boolean(busy)} className="card flex items-center gap-4 p-4 text-left transition hover:-translate-y-0.5 hover:shadow-md disabled:opacity-60">
            <span className={cn("grid size-12 place-items-center rounded-xl", tone)}>{busy === format ? <Loader2 className="size-5 animate-spin" /> : <Icon className="size-5" />}</span>
            <span><span className="block font-semibold">Download {label}</span><span className="block text-xs text-muted">{hint}</span></span>
          </button>
        ))}
      </div>

      {isError ? <div className="mt-6"><ErrorState error={error} onRetry={refetch} /></div> : (
        <div className={cn("mt-8 space-y-8 transition-opacity", isFetching && "opacity-60")}>
          {isLoading || !report ? (
            <div className="grid gap-3 sm:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-24" />)}</div>
          ) : (
            <>
              <div>
                <p className="eyebrow">Preview</p>
                <h2 className="h-display mt-1 text-2xl">{report.title}</h2>
                <p className="text-sm text-muted">{report.period}{report.filters.length > 0 && ` · ${report.filters.join(" · ")}`}</p>
              </div>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {report.summary.map((m) => (
                  <div key={m.label} className="card border-l-4 border-l-gold p-4">
                    <p className="text-xs uppercase tracking-wide text-muted">{m.label}</p>
                    <p className="mt-1 font-display text-xl tabular-nums sm:text-2xl">{m.value}</p>
                    {m.note && <p className="text-xs text-muted">{m.note}</p>}
                  </div>
                ))}
              </div>
              <div className="grid gap-8 lg:grid-cols-2">
                {report.sections.filter((s) => s.half).map((s) => <SectionTable key={s.title} sec={s} />)}
              </div>
              {report.sections.filter((s) => !s.half).map((s) => <SectionTable key={s.title} sec={s} limit={s.primary ? 15 : undefined} />)}
            </>
          )}
        </div>
      )}
    </>
  )
}
