import { useMemo, useState } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ArrowLeft, Plus, Trash2, Search, PackagePlus, UserRound, X, Truck, Store } from "lucide-react"
import { api, imageUrl } from "../../lib/api"
import { useToast } from "../../context/ToastContext"
import { useDebounced, useDocumentTitle, useSettings } from "../../hooks/queries"
import { cn, slotLabel, som, STATUS_META } from "../../lib/format"
import { PageHeader } from "../components/shared"
import { Button, ErrorState, Input, PageLoader, QtyStepper, Select, Textarea, Toggle } from "../../components/ui"

let keySeq = 0
const nextKey = () => `l${++keySeq}`

export default function OrderForm() {
  const { id } = useParams()
  const isNew = !id
  const settings = useSettings()
  const order = useQuery({ enabled: !isNew, queryKey: ["admin", "order", id], queryFn: () => api(`/admin/orders/${id}`) })
  useDocumentTitle(isNew ? "New order" : "Edit order")
  if (settings.isLoading || (!isNew && order.isLoading)) return <PageLoader />
  if (order.isError) return <ErrorState error={order.error} onRetry={order.refetch} />
  return <OrderEditor key={id || "new"} order={order.data?.order} settings={settings.data || {}} />
}

function useSearch(path, q, enabled = true) {
  const dq = useDebounced(q, 250)
  return useQuery({
    queryKey: ["admin", "search", path, dq],
    queryFn: () => api(path, { params: { q: dq, limit: 8 } }),
    enabled: enabled && dq.trim().length > 0,
    staleTime: 10_000,
  })
}

function ProductPicker({ onPick }) {
  const [q, setQ] = useState("")
  const [open, setOpen] = useState(false)
  const res = useSearch("/admin/products", q)
  return (
    <div className="relative">
      <Search className="pointer-events-none absolute left-3 top-3 size-4 text-muted" />
      <input
        value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true) }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder="Search products to add…"
        className="input h-10 pl-9"
        aria-label="Search products"
      />
      {open && q.trim() && (
        <div className="absolute inset-x-0 top-11 z-20 max-h-80 overflow-y-auto rounded-xl border border-line bg-white p-1 shadow-xl">
          {res.isLoading && <p className="p-3 text-sm text-muted">Searching…</p>}
          {res.data?.items.length === 0 && <p className="p-3 text-sm text-muted">No products match “{q}”.</p>}
          {res.data?.items.map((p) => (
            <button
              type="button"
              key={p._id}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => { onPick(p); setQ(""); setOpen(false) }}
              className="flex w-full items-center gap-3 rounded-lg p-2 text-left hover:bg-cream"
            >
              <img src={imageUrl(p.image)} alt="" className="size-10 rounded-lg object-cover" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{p.name}{p.isActive === false && <span className="ml-1 text-xs text-muted">(hidden)</span>}</span>
                <span className={cn("text-xs", p.stock > 0 ? "text-muted" : "text-red-600")}>{p.stock > 0 ? `${p.stock} in stock` : "Out of stock"}</span>
              </span>
              <span className="text-sm font-semibold">{som(p.price)}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function CustomerPicker({ onPick }) {
  const [q, setQ] = useState("")
  const [open, setOpen] = useState(false)
  const res = useSearch("/admin/customers", q)
  return (
    <div className="relative">
      <UserRound className="pointer-events-none absolute left-3 top-3 size-4 text-muted" />
      <input
        value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true) }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder="Find a registered customer (optional)"
        className="input h-10 pl-9"
        aria-label="Find customer"
      />
      {open && q.trim() && (
        <div className="absolute inset-x-0 top-11 z-20 max-h-72 overflow-y-auto rounded-xl border border-line bg-white p-1 shadow-xl">
          {res.data?.items.length === 0 && <p className="p-3 text-sm text-muted">No customer found. Fill in the details below.</p>}
          {res.data?.items.map((c) => (
            <button type="button" key={c._id} onMouseDown={(e) => e.preventDefault()} onClick={() => { onPick(c); setQ(""); setOpen(false) }} className="block w-full rounded-lg p-2 text-left text-sm hover:bg-cream">
              <span className="font-medium">{c.firstName} {c.lastName}</span>
              <span className="block text-xs text-muted">{c.email}{c.phone && ` · ${c.phone}`} · {c.orderCount} orders</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function OrderEditor({ order, settings }) {
  const isNew = !order
  const navigate = useNavigate()
  const toast = useToast()
  const qc = useQueryClient()
  const a = order?.deliveryAddress || {}

  const [lines, setLines] = useState(() =>
    (order?.items || []).map((i) => ({ key: nextKey(), product: i.product?._id || i.product || null, name: i.name, price: i.price, quantity: i.quantity, image: i.image }))
  )
  const [customer, setCustomer] = useState({ firstName: a.firstName || "", lastName: a.lastName || "", phone: a.phone || "", email: a.email || "" })
  const [linked, setLinked] = useState(order?.user ? { _id: order.user._id || order.user, label: order.user.email || "Customer account" } : null)
  const [method, setMethod] = useState(order?.deliveryMethod || "delivery")
  const [address, setAddress] = useState({ address: method === "delivery" ? a.address || "" : "", city: method === "delivery" ? a.city || "Tashkent" : "Tashkent", district: a.district || "" })
  const [slot, setSlot] = useState({ date: order?.deliverySlot?.date || settings.storeToday || new Date().toLocaleDateString("en-CA"), time: order?.deliverySlot?.time || settings.deliverySlots?.[0] || "" })
  const [notes, setNotes] = useState(a.notes || "")
  const [payment, setPayment] = useState({ method: order?.paymentMethod || "cash", status: order?.paymentStatus || "pending" })
  const [status, setStatus] = useState("confirmed")
  const [autoFee, setAutoFee] = useState(isNew)
  const [fee, setFee] = useState(order?.deliveryFee ?? settings.deliveryFee ?? 0)
  const [discount, setDiscount] = useState(order?.discount || 0)
  const [adminNotes, setAdminNotes] = useState(order?.adminNotes || "")
  const [custom, setCustom] = useState(null)

  const subtotal = lines.reduce((s, l) => s + (Number(l.price) || 0) * l.quantity, 0)
  const computedFee = method === "pickup" || subtotal >= (settings.freeDeliveryThreshold ?? Infinity) ? 0 : settings.deliveryFee || 0
  const deliveryFee = autoFee ? computedFee : Number(fee) || 0
  const total = Math.max(0, subtotal - (Number(discount) || 0) + deliveryFee)

  const slots = useMemo(() => {
    const list = [...(settings.deliverySlots || [])]
    if (slot.time && !list.includes(slot.time)) list.unshift(slot.time)
    return list
  }, [settings.deliverySlots, slot.time])

  const addProduct = (p) => {
    setLines((ls) => {
      const found = ls.find((l) => l.product === p._id && Number(l.price) === p.price)
      if (found) return ls.map((l) => (l === found ? { ...l, quantity: l.quantity + 1 } : l))
      return [...ls, { key: nextKey(), product: p._id, name: p.name, price: p.price, quantity: 1, image: p.image, stock: p.stock }]
    })
  }
  const update = (key, patch) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)))

  const save = useMutation({
    mutationFn: () => {
      const body = {
        items: lines.map((l) => (l.product ? { product: l.product, quantity: l.quantity, price: Number(l.price) || 0 } : { name: l.name, price: Number(l.price) || 0, quantity: l.quantity })),
        customer,
        userId: linked?._id || "",
        deliveryMethod: method,
        address: method === "delivery" ? address : undefined,
        deliverySlot: slot,
        notes,
        paymentMethod: payment.method,
        paymentStatus: payment.status,
        deliveryFee: autoFee ? undefined : Number(fee) || 0,
        discount: Number(discount) || 0,
        adminNotes,
        ...(isNew ? { status } : {}),
      }
      return isNew ? api("/admin/orders", { method: "POST", body }) : api(`/admin/orders/${order._id}`, { method: "PUT", body })
    },
    onSuccess: (d) => {
      toast.success(isNew ? `Order ${d.order.orderNumber} created` : "Order saved")
      qc.invalidateQueries({ queryKey: ["admin"] })
      navigate(`/admin/orders/${d.order._id}`)
    },
    onError: (e) => toast.error(e.message),
  })

  const submit = (e) => {
    e.preventDefault()
    if (!lines.length) return toast.error("Add at least one item")
    if (method === "delivery" && (!address.address || !address.city)) return toast.error("Enter the delivery address")
    save.mutate()
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <Link to={order ? `/admin/orders/${order._id}` : "/admin/orders"} className="inline-flex items-center gap-1 text-sm text-muted hover:text-cocoa"><ArrowLeft className="size-4" />{order ? `Order ${order.orderNumber}` : "Orders"}</Link>
      <PageHeader
        title={isNew ? "New order" : `Edit ${order.orderNumber || "order"}`}
        subtitle={isNew ? "For phone, Telegram or walk-in orders. Stock is reserved when you save." : "Changes to items update stock automatically."}
        actions={<><Button type="button" variant="ghost" onClick={() => navigate(-1)}>Cancel</Button><Button type="submit" loading={save.isPending}>{isNew ? "Create order" : "Save changes"}</Button></>}
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-6">
          {/* ITEMS */}
          <section className="card p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">Items</h2>
              <Button type="button" size="sm" variant="ghost" onClick={() => setCustom({ name: "", price: "", quantity: 1 })}><PackagePlus className="size-4" />Custom item</Button>
            </div>
            <ProductPicker onPick={addProduct} />
            {custom && (
              <div className="mt-3 grid items-end gap-2 rounded-xl bg-cream/60 p-3 sm:grid-cols-[1fr_140px_auto_auto]">
                <Input label="Item name" value={custom.name} onChange={(e) => setCustom({ ...custom, name: e.target.value })} placeholder="e.g. Custom birthday cake" />
                <Input label="Price (so'm)" type="number" min="0" value={custom.price} onChange={(e) => setCustom({ ...custom, price: e.target.value })} />
                <Button type="button" size="md" onClick={() => {
                  if (!custom.name.trim() || custom.price === "") return toast.error("Enter a name and price")
                  setLines((ls) => [...ls, { key: nextKey(), product: null, name: custom.name.trim(), price: Number(custom.price), quantity: 1 }])
                  setCustom(null)
                }}>Add</Button>
                <Button type="button" variant="ghost" size="icon" aria-label="Close" onClick={() => setCustom(null)}><X className="size-4" /></Button>
              </div>
            )}
            {lines.length === 0 ? (
              <p className="mt-6 rounded-xl border border-dashed border-line p-8 text-center text-sm text-muted">Search above to add products, or add a custom item.</p>
            ) : (
              <ul className="mt-4 divide-y divide-line">
                {lines.map((l) => (
                  <li key={l.key} className="flex flex-wrap items-center gap-3 py-3">
                    {l.product ? <img src={imageUrl(l.image)} alt="" className="size-12 rounded-lg object-cover" /> : <span className="grid size-12 place-items-center rounded-lg bg-honey/20 text-xs font-bold">✦</span>}
                    <div className="min-w-32 flex-1">
                      <input value={l.name} onChange={(e) => update(l.key, { name: e.target.value })} disabled={Boolean(l.product)} className="w-full bg-transparent text-sm font-medium outline-none disabled:text-cocoa" aria-label="Item name" />
                      {l.stock != null && <p className={cn("text-xs", l.quantity > l.stock ? "text-red-600" : "text-muted")}>{l.stock} in stock</p>}
                      {!l.product && <p className="text-xs text-muted">Custom item · no stock tracking</p>}
                    </div>
                    <label className="flex items-center gap-1 text-xs text-muted">
                      Price
                      <input type="number" min="0" value={l.price} onChange={(e) => update(l.key, { price: e.target.value })} className="input h-9 w-24 text-right" aria-label={`Price for ${l.name}`} />
                    </label>
                    <QtyStepper size="sm" value={l.quantity} min={1} max={1000} onChange={(v) => update(l.key, { quantity: v })} />
                    <span className="w-24 text-right text-sm font-semibold">{som((Number(l.price) || 0) * l.quantity)}</span>
                    <button type="button" onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))} className="grid size-8 place-items-center rounded-lg text-muted hover:bg-red-50 hover:text-red-600" aria-label={`Remove ${l.name}`}><Trash2 className="size-4" /></button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* CUSTOMER */}
          <section className="card space-y-4 p-5 sm:p-6">
            <h2 className="font-semibold">Customer</h2>
            {linked ? (
              <div className="flex items-center justify-between gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
                <span>Linked to account <strong>{linked.label}</strong>. It will show in their order history.</span>
                <button type="button" onClick={() => setLinked(null)} className="text-xs font-semibold underline">Unlink</button>
              </div>
            ) : (
              <CustomerPicker onPick={(c) => { setLinked({ _id: c._id, label: c.email }); setCustomer({ firstName: c.firstName, lastName: c.lastName, phone: c.phone || customer.phone, email: c.email }) }} />
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="First name" required value={customer.firstName} onChange={(e) => setCustomer({ ...customer, firstName: e.target.value })} />
              <Input label="Last name" value={customer.lastName} onChange={(e) => setCustomer({ ...customer, lastName: e.target.value })} />
              <Input label="Phone" type="tel" required value={customer.phone} onChange={(e) => setCustomer({ ...customer, phone: e.target.value })} placeholder="+998 90 123 45 67" />
              <Input label="Email" type="email" value={customer.email} onChange={(e) => setCustomer({ ...customer, email: e.target.value })} hint="Optional — they'll get status emails" />
            </div>
          </section>

          {/* DELIVERY */}
          <section className="card space-y-4 p-5 sm:p-6">
            <h2 className="font-semibold">Delivery</h2>
            <div className="grid grid-cols-2 gap-2">
              {[["delivery", "Delivery", Truck], ["pickup", "Pickup in store", Store]].map(([v, label, Icon]) => (
                <button type="button" key={v} onClick={() => setMethod(v)} className={cn("flex items-center justify-center gap-2 rounded-xl border-2 p-3 text-sm font-semibold transition", method === v ? "border-cocoa bg-cyan-pale" : "border-cocoa/20 hover:border-cocoa")}>
                  <Icon className="size-4" />{label}
                </button>
              ))}
            </div>
            {method === "delivery" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Input className="sm:col-span-2" label="Address" required value={address.address} onChange={(e) => setAddress({ ...address, address: e.target.value })} />
                <Input label="District" value={address.district} onChange={(e) => setAddress({ ...address, district: e.target.value })} />
                <Input label="City" required value={address.city} onChange={(e) => setAddress({ ...address, city: e.target.value })} />
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Date" type="date" required value={slot.date} onChange={(e) => setSlot({ ...slot, date: e.target.value })} />
              <Select label="Time" value={slot.time} onChange={(e) => setSlot({ ...slot, time: e.target.value })}>
                {slots.map((s) => <option key={s} value={s}>{slotLabel(s)}</option>)}
              </Select>
            </div>
            <Textarea label="Customer notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Door code, cake inscription, call on arrival…" />
          </section>
        </div>

        {/* SIDEBAR */}
        <aside className="space-y-6 lg:sticky lg:top-20 lg:self-start">
          <section className="card space-y-4 p-5">
            <h2 className="font-semibold">Payment & status</h2>
            {isNew && (
              <Select label="Start as" value={status} onChange={(e) => setStatus(e.target.value)}>
                {["pending", "confirmed", "preparing", "ready", "out_for_delivery", "delivered"].map((s) => <option key={s} value={s}>{STATUS_META[s].label}</option>)}
              </Select>
            )}
            <Select label="Payment method" value={payment.method} onChange={(e) => setPayment({ ...payment, method: e.target.value })}>
              <option value="cash">Cash</option><option value="card_on_delivery">Card on delivery</option><option value="payme">Payme</option><option value="click">Click</option><option value="qr">QR code</option><option value="card">Card (online)</option>
            </Select>
            <Select label="Payment status" value={payment.status} onChange={(e) => setPayment({ ...payment, status: e.target.value })}>
              <option value="pending">Unpaid</option><option value="paid">Paid</option><option value="failed">Failed</option><option value="refunded">Refunded</option>
            </Select>
          </section>

          <section className="card space-y-4 p-5">
            <h2 className="font-semibold">Summary</h2>
            <Toggle checked={autoFee} onChange={(v) => { setAutoFee(v); if (!v) setFee(computedFee) }} label="Automatic delivery fee" description={`${som(settings.deliveryFee)}, free over ${som(settings.freeDeliveryThreshold)}`} />
            {!autoFee && <Input label="Delivery fee (so'm)" type="number" min="0" value={fee} onChange={(e) => setFee(e.target.value)} />}
            <Input label="Discount (so'm)" type="number" min="0" value={discount} onChange={(e) => setDiscount(e.target.value)} />
            <dl className="space-y-1.5 border-t border-line pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{som(subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd>{deliveryFee ? som(deliveryFee) : "Free"}</dd></div>
              {Number(discount) > 0 && <div className="flex justify-between text-emerald-700"><dt>Discount</dt><dd>−{som(discount)}</dd></div>}
              <div className="flex justify-between pt-2 text-lg font-semibold"><dt>Total</dt><dd>{som(total)}</dd></div>
            </dl>
            <Textarea label="Internal notes" rows={2} value={adminNotes} onChange={(e) => setAdminNotes(e.target.value)} placeholder="Only visible to staff" />
            <Button type="submit" className="w-full" loading={save.isPending}><Plus className={cn("size-4", !isNew && "hidden")} />{isNew ? "Create order" : "Save changes"}</Button>
          </section>
        </aside>
      </div>
    </form>
  )
}
