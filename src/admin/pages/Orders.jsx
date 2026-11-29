import { useState } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Download, ChevronRight, ShoppingCart } from "lucide-react"
import { api, download } from "../../lib/api"
import { useToast } from "../../context/ToastContext"
import { useDebounced, useDocumentTitle } from "../../hooks/queries"
import { relTime, slotDate, slotLabel, som, STATUS_META } from "../../lib/format"
import { nextStep } from "../../lib/orderFlow"
import { PageHeader, SearchInput, Table, TableSkeleton, Tabs, Td, Th } from "../components/shared"
import { Button, EmptyState, ErrorState, Pagination, PaymentBadge, StatusBadge } from "../../components/ui"

export default function Orders() {
  useDocumentTitle("Orders")
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const toast = useToast()
  const qc = useQueryClient()
  const status = params.get("status") || "all"
  const page = Number(params.get("page")) || 1
  const [q, setQ] = useState(params.get("q") || "")
  const [from, setFrom] = useState(params.get("from") || "")
  const [to, setTo] = useState(params.get("to") || "")
  const [deliveryDate, setDeliveryDate] = useState(params.get("date") || "")
  const dq = useDebounced(q)

  const set = (patch) => {
    const next = new URLSearchParams(params)
    Object.entries(patch).forEach(([k, v]) => (v && v !== "all" ? next.set(k, v) : next.delete(k)))
    if (!("page" in patch)) next.delete("page")
    setParams(next, { replace: true })
  }

  const filters = { status, page, q: dq, from, to, date: deliveryDate, limit: 20 }
  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ["admin", "orders", filters],
    queryFn: () => api("/admin/orders", { params: filters }),
    placeholderData: keepPreviousData,
    refetchInterval: 30_000,
  })
  const counts = useQuery({ queryKey: ["admin", "counts"], queryFn: () => api("/admin/counts") })

  const advance = useMutation({
    mutationFn: ({ id, status }) => api(`/admin/orders/${id}/status`, { method: "PATCH", body: { status } }),
    onSuccess: (d) => {
      toast.success(`${d.order.orderNumber} → ${STATUS_META[d.order.status].label}`)
      qc.invalidateQueries({ queryKey: ["admin"] })
    },
    onError: (e) => toast.error(e.message),
  })

  const exportCsv = async () => {
    try {
      await download("/admin/orders/export", { status, q: dq, from, to, date: deliveryDate }, `orders-${new Date().toISOString().slice(0, 10)}.csv`)
    } catch (e) {
      toast.error(e.message)
    }
  }

  const today = new Date().toLocaleDateString("en-CA")
  return (
    <>
      <PageHeader title="Orders" subtitle={data ? `${data.meta.total} orders` : " "} actions={<Button variant="soft" size="sm" onClick={exportCsv}><Download className="size-4" />Export CSV</Button>} />

      <div className="mb-4 space-y-3">
        <Tabs
          value={status}
          onChange={(v) => set({ status: v })}
          options={[
            { value: "all", label: "All" },
            { value: "pending", label: "Pending", count: counts.data?.pendingOrders },
            ...["confirmed", "preparing", "ready", "out_for_delivery", "delivered", "cancelled"].map((s) => ({ value: s, label: STATUS_META[s].label })),
          ]}
        />
        <div className="flex flex-wrap items-end gap-3">
          <SearchInput value={q} onChange={(v) => { setQ(v); set({ q: v }) }} placeholder="Order #, name, phone, email" className="min-w-60 flex-1" />
          <label className="text-xs text-muted">Placed from<input type="date" value={from} onChange={(e) => { setFrom(e.target.value); set({ from: e.target.value }) }} className="input mt-1 h-10" /></label>
          <label className="text-xs text-muted">to<input type="date" value={to} onChange={(e) => { setTo(e.target.value); set({ to: e.target.value }) }} className="input mt-1 h-10" /></label>
          <label className="text-xs text-muted">Delivery day<input type="date" value={deliveryDate} onChange={(e) => { setDeliveryDate(e.target.value); set({ date: e.target.value }) }} className="input mt-1 h-10" /></label>
          <Button size="sm" variant={deliveryDate === today ? "primary" : "ghost"} onClick={() => { const v = deliveryDate === today ? "" : today; setDeliveryDate(v); set({ date: v }) }}>Today's deliveries</Button>
        </div>
      </div>

      {isError ? <ErrorState error={error} onRetry={refetch} /> : (
        <>
          <Table className={isFetching && !isLoading ? "opacity-70 transition-opacity" : ""}>
            <thead>
              <tr><Th>Order</Th><Th>Customer</Th><Th>Delivery slot</Th><Th>Total</Th><Th>Status</Th><Th>Payment</Th><Th className="text-right">Action</Th></tr>
            </thead>
            {isLoading ? <TableSkeleton cols={7} /> : (
              <tbody>
                {data.items.map((o) => {
                  const n = nextStep(o)
                  return (
                    <tr key={o._id} className="cursor-pointer hover:bg-cream/30" onClick={() => navigate(`/admin/orders/${o._id}`)}>
                      <Td><p className="font-mono text-xs font-semibold">{o.orderNumber || o._id.slice(-8)}</p><p className="text-xs text-muted">{relTime(o.createdAt)}</p></Td>
                      <Td><p className="font-medium">{o.deliveryAddress?.firstName} {o.deliveryAddress?.lastName}</p><p className="text-xs text-muted">{o.deliveryAddress?.phone}</p></Td>
                      <Td><p className="whitespace-nowrap">{slotDate(o.deliverySlot?.date)}</p><p className="whitespace-nowrap text-xs text-muted">{slotLabel(o.deliverySlot?.time)} · {o.deliveryMethod === "pickup" ? "Pickup" : o.deliveryAddress?.district || "Delivery"}</p></Td>
                      <Td className="whitespace-nowrap font-semibold">{som(o.totalPrice)}</Td>
                      <Td><StatusBadge status={o.status} /></Td>
                      <Td><PaymentBadge status={o.paymentStatus} /></Td>
                      <Td className="text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1">
                          {n && <Button size="sm" variant="soft" loading={advance.isPending && advance.variables?.id === o._id} onClick={() => advance.mutate({ id: o._id, status: n.status })}>{n.label}</Button>}
                          <Link to={`/admin/orders/${o._id}`} className="grid size-8 place-items-center rounded-lg text-muted hover:bg-cream" aria-label="Open order"><ChevronRight className="size-4" /></Link>
                        </div>
                      </Td>
                    </tr>
                  )
                })}
              </tbody>
            )}
          </Table>
          {data?.items.length === 0 && <EmptyState icon={ShoppingCart} title="No orders found">Try a different filter.</EmptyState>}
          <div className="mt-6"><Pagination page={page} pages={data?.meta.pages} onChange={(p) => set({ page: String(p) })} /></div>
        </>
      )}
    </>
  )
}
