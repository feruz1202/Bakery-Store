import { useState } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ArrowLeft, Printer, Phone, Mail, MapPin, User, Pencil, Trash2, Wand2 } from "lucide-react"
import { useAuth } from "../../context/AuthContext"
import { api, imageUrl } from "../../lib/api"
import { useToast } from "../../context/ToastContext"
import { useDocumentTitle } from "../../hooks/queries"
import { dateTime, PAYMENT_METHODS, slotDate, slotLabel, som, STATUS_META } from "../../lib/format"
import { FLOW, nextStep } from "../../lib/orderFlow"
import OrderTimeline from "../../components/OrderTimeline"
import { Button, ConfirmDialog, ErrorState, PageLoader, PaymentBadge, Select, StatusBadge, Textarea, Toggle } from "../../components/ui"

function NotesBox({ initial, onSave, saving }) {
  const [value, setValue] = useState(initial)
  return (
    <>
      <Textarea label="Internal notes" rows={3} value={value} onChange={(e) => setValue(e.target.value)} placeholder="Only visible to staff" />
      <Button size="sm" variant="soft" disabled={value === initial} loading={saving} onClick={() => onSave(value)}>Save notes</Button>
    </>
  )
}

export default function OrderDetail() {
  const { id } = useParams()
  const qc = useQueryClient()
  const toast = useToast()
  const [note, setNote] = useState("")
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [restock, setRestock] = useState(true)
  const [override, setOverride] = useState("")
  const { isAdmin } = useAuth()
  const navigate = useNavigate()

  const [deleted, setDeleted] = useState(false)
  const { data, isLoading, isError, error, refetch } = useQuery({ queryKey: ["admin", "order", id], queryFn: () => api(`/admin/orders/${id}`), enabled: !deleted })
  const o = data?.order
  useDocumentTitle(o ? `Order ${o.orderNumber}` : "Order")

  const onDone = (msg) => () => { toast.success(msg); qc.invalidateQueries({ queryKey: ["admin"] }) }
  const status = useMutation({
    mutationFn: (s) => api(`/admin/orders/${id}/status`, { method: "PATCH", body: { status: s, note: note || undefined, force: s === override || undefined } }),
    onSuccess: (d) => { setNote(""); setOverride(""); setConfirmCancel(false); onDone(`Status updated to ${STATUS_META[d.order.status].label}`)() },
    onError: (e) => toast.error(e.message),
  })
  const patch = useMutation({
    mutationFn: (body) => api(`/admin/orders/${id}`, { method: "PATCH", body }),
    onSuccess: onDone("Order updated"),
    onError: (e) => toast.error(e.message),
  })

  const remove = useMutation({
    mutationFn: () => api(`/admin/orders/${id}`, { method: "DELETE", params: { restock } }),
    onSuccess: (d) => { setDeleted(true); toast.success(d.message); navigate("/admin/orders", { replace: true }); qc.invalidateQueries({ queryKey: ["admin", "orders"] }); qc.invalidateQueries({ queryKey: ["admin", "counts"] }) },
    onError: (e) => toast.error(e.message),
  })

  if (isLoading) return <PageLoader />
  if (isError) return <ErrorState error={error} onRetry={refetch} />

  const a = o.deliveryAddress || {}
  const n = nextStep(o)
  const options = FLOW[o.status] || []

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link to="/admin/orders" className="inline-flex items-center gap-1 text-sm text-muted hover:text-cocoa"><ArrowLeft className="size-4" />Orders</Link>
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" size="sm" onClick={() => window.print()}><Printer className="size-4" />Print packing slip</Button>
          <Button variant="soft" size="sm" to={`/admin/orders/${id}/edit`}><Pencil className="size-4" />Edit order</Button>
          {isAdmin && <Button variant="danger-soft" size="sm" onClick={() => setConfirmDelete(true)}><Trash2 className="size-4" />Delete</Button>}
        </div>
      </div>

      <div className="card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-mono text-2xl font-semibold">{o.orderNumber || o._id}</h1>
            <p className="mt-1 text-sm text-muted">Placed {dateTime(o.createdAt)}</p>
          </div>
          <div className="flex items-center gap-2"><StatusBadge status={o.status} /><PaymentBadge status={o.paymentStatus} /></div>
        </div>
        <div className="mt-8"><OrderTimeline status={o.status} history={o.statusHistory} method={o.deliveryMethod} /></div>

        {options.length > 0 && (
          <div className="mt-8 flex flex-wrap items-end gap-3 border-t border-line pt-6 print:hidden">
            <Textarea className="min-w-60 flex-1" label="Note (optional, shown in history)" rows={1} value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} />
            {n && <Button loading={status.isPending && status.variables === n.status} onClick={() => status.mutate(n.status)}>{n.label}</Button>}
            {options.filter((s) => s !== "cancelled" && s !== n?.status).map((s) => (
              <Button key={s} variant="soft" loading={status.isPending && status.variables === s} onClick={() => status.mutate(s)}>{STATUS_META[s].label}</Button>
            ))}
            <Button variant="danger-soft" onClick={() => setConfirmCancel(true)}>Cancel order</Button>
          </div>
        )}
        {isAdmin && (
          <div className="mt-6 flex flex-wrap items-end gap-3 rounded-xl bg-cream/50 p-4 print:hidden">
            <Wand2 className="mb-2.5 size-4 text-muted" />
            <Select className="w-56" label="Set any status (admin override)" value={override} onChange={(e) => setOverride(e.target.value)}>
              <option value="">Choose…</option>
              {Object.entries(STATUS_META).filter(([k]) => k !== o.status).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </Select>
            <Button variant="outline" size="md" disabled={!override} loading={status.isPending && status.variables === override} onClick={() => status.mutate(override)}>Apply</Button>
            <p className="basis-full text-xs text-muted">Skips the normal step-by-step flow. Re-opening a cancelled order takes its items out of stock again.</p>
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card p-6 lg:col-span-2">
          <h2 className="mb-4 font-semibold">Items</h2>
          <ul className="divide-y divide-line">
            {o.items.map((i, idx) => (
              <li key={idx} className="flex items-center gap-4 py-3">
                <img src={imageUrl(i.image)} alt="" className="size-14 rounded-xl object-cover print:hidden" />
                <div className="flex-1 text-sm">
                  {i.product ? <Link to={`/admin/products/${i.product}`} className="font-medium hover:text-gold">{i.name}</Link> : <span className="font-medium">{i.name}</span>}
                  <p className="text-muted">{som(i.price)} each</p>
                </div>
                <span className="rounded-lg bg-cream px-2.5 py-1 text-sm font-bold">× {i.quantity}</span>
                <span className="w-28 text-right text-sm font-semibold">{som(i.price * i.quantity)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 space-y-1.5 border-t border-line pt-4 text-sm">
            <div className="flex justify-between"><span className="text-muted">Subtotal</span><span>{som(o.subtotal || o.totalPrice)}</span></div>
            {o.discount > 0 && <div className="flex justify-between text-emerald-700"><span>Discount {o.couponCode && `(${o.couponCode})`}</span><span>−{som(o.discount)}</span></div>}
            <div className="flex justify-between"><span className="text-muted">Delivery</span><span>{o.deliveryFee ? som(o.deliveryFee) : "Free"}</span></div>
            <div className="flex justify-between pt-2 text-lg font-semibold"><span>Total</span><span>{som(o.totalPrice)}</span></div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card space-y-3 p-6 text-sm">
            <h2 className="font-semibold">Customer</h2>
            <p className="flex items-center gap-2"><User className="size-4 text-muted" />{a.firstName} {a.lastName}{!o.user && <span className="text-xs text-muted">(guest)</span>}</p>
            {a.phone && <a href={`tel:${a.phone}`} className="flex items-center gap-2 hover:text-gold"><Phone className="size-4 text-muted" />{a.phone}</a>}
            {a.email && <a href={`mailto:${a.email}`} className="flex items-center gap-2 break-all hover:text-gold"><Mail className="size-4 text-muted" />{a.email}</a>}
            {o.user && <Link to={`/admin/customers/${o.user._id}`} className="link block text-xs print:hidden">View customer profile</Link>}
          </div>
          <div className="card space-y-2 p-6 text-sm">
            <h2 className="font-semibold">{o.deliveryMethod === "pickup" ? "Pickup" : "Delivery"}</h2>
            <p className="font-medium">{slotDate(o.deliverySlot?.date)} · {slotLabel(o.deliverySlot?.time)}</p>
            <p className="flex gap-2"><MapPin className="mt-0.5 size-4 shrink-0 text-muted" />{[a.address, a.district, a.city].filter(Boolean).join(", ")}</p>
            {a.notes && <p className="rounded-lg bg-honey/25 p-3 text-cocoa">{a.notes}</p>}
            {o.deliveryMethod !== "pickup" && a.address && (
              <a className="link block text-xs print:hidden" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([a.address, a.district, a.city].filter(Boolean).join(", "))}`}>Open in Maps</a>
            )}
          </div>
          <div className="card space-y-4 p-6 text-sm print:hidden">
            <h2 className="font-semibold">Payment</h2>
            <p>{PAYMENT_METHODS[o.paymentMethod]}{o.payment?.cardMask && <span className="text-muted"> · •••• {o.payment.cardMask.slice(-4)}</span>}</p>
            {o.payment?.paidAt && <p className="text-muted">Paid online {dateTime(o.payment.paidAt)}{o.payment.transactionId && <>, ref <span className="font-mono">{o.payment.transactionId}</span></>}</p>}
            <Select label="Payment status" value={o.paymentStatus} onChange={(e) => patch.mutate({ paymentStatus: e.target.value })}>
              <option value="pending">Unpaid</option><option value="paid">Paid</option><option value="failed">Failed</option><option value="refunded">Refunded</option>
            </Select>
            <NotesBox key={o._id} initial={o.adminNotes || ""} saving={patch.isPending} onSave={(adminNotes) => patch.mutate({ adminNotes })} />
          </div>
        </div>
      </div>

      {o.statusHistory?.length > 0 && (
        <div className="card p-6 print:hidden">
          <h2 className="mb-4 font-semibold">History</h2>
          <ol className="space-y-3 text-sm">
            {[...o.statusHistory].reverse().map((h, i) => (
              <li key={i} className="flex gap-3">
                <span className="mt-1.5 size-2 shrink-0 rounded-full bg-gold" />
                <div>
                  <p><strong>{STATUS_META[h.status]?.label || h.status}</strong> <span className="text-muted">· {dateTime(h.at)}{h.by && ` · by ${h.by.firstName}`}</span></p>
                  {h.note && <p className="text-muted">{h.note}</p>}
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}

      <ConfirmDialog open={confirmDelete} onClose={() => setConfirmDelete(false)} onConfirm={() => remove.mutate()} loading={remove.isPending} title={`Delete order ${o.orderNumber || ""}?`} confirmLabel="Delete permanently" danger>
        <p className="mb-4">The order disappears from the dashboard, reports and the customer's history. This can’t be undone. Cancelling keeps a record instead.</p>
        {o.status !== "cancelled" && o.status !== "delivered" && <Toggle checked={restock} onChange={setRestock} label="Return items to stock" />}
      </ConfirmDialog>

      <ConfirmDialog open={confirmCancel} onClose={() => setConfirmCancel(false)} onConfirm={() => status.mutate("cancelled")} loading={status.isPending} title="Cancel this order?" confirmLabel="Cancel order" danger>
        Stock will be returned to inventory and any coupon use released. The customer will be emailed. {note ? `Reason: “${note}”` : "Add a note above to record the reason."}
      </ConfirmDialog>
    </div>
  )
}
