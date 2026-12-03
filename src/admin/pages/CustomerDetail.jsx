import { useState } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ArrowLeft, Mail, Phone, MapPin, Trash2 } from "lucide-react"
import { api } from "../../lib/api"
import { useAuth } from "../../context/AuthContext"
import { useToast } from "../../context/ToastContext"
import { useDocumentTitle } from "../../hooks/queries"
import { date, dateTime, som } from "../../lib/format"
import { StatCard, Table, Td, Th } from "../components/shared"
import { Badge, Button, ConfirmDialog, ErrorState, PageLoader, Select, StatusBadge, Toggle } from "../../components/ui"

export default function CustomerDetail() {
  const { id } = useParams()
  const { user: me, isAdmin } = useAuth()
  const toast = useToast()
  const qc = useQueryClient()
  const { data, isLoading, isError, error, refetch } = useQuery({ queryKey: ["admin", "customer", id], queryFn: () => api(`/admin/customers/${id}`) })
  const c = data?.customer
  useDocumentTitle(c ? `${c.firstName} ${c.lastName}` : "Customer")

  const update = useMutation({
    mutationFn: (body) => api(`/admin/customers/${id}`, { method: "PATCH", body }),
    onSuccess: () => { toast.success("Account updated"); qc.invalidateQueries({ queryKey: ["admin"] }) },
    onError: (e) => toast.error(e.message),
  })

  const navigate = useNavigate()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const remove = useMutation({
    mutationFn: () => api(`/admin/customers/${id}`, { method: "DELETE" }),
    onSuccess: (d) => { toast.success(d.message); qc.invalidateQueries({ queryKey: ["admin"] }); navigate("/admin/customers", { replace: true }) },
    onError: (e) => toast.error(e.message),
  })

  if (isLoading) return <PageLoader />
  if (isError) return <ErrorState error={error} onRetry={refetch} />

  const live = data.orders.filter((o) => o.status !== "cancelled")
  const spent = live.reduce((s, o) => s + o.totalPrice, 0)
  const isSelf = me._id === c._id

  return (
    <div className="space-y-6">
      <Link to="/admin/customers" className="inline-flex items-center gap-1 text-sm text-muted hover:text-cocoa"><ArrowLeft className="size-4" />Customers</Link>
      <div className="card flex flex-wrap items-center gap-5 p-6">
        <span className="grid size-16 place-items-center rounded-full bg-honey/25 font-display text-2xl">{c.firstName[0]}{c.lastName[0]}</span>
        <div className="flex-1">
          <h1 className="font-display text-2xl">{c.firstName} {c.lastName}</h1>
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
            <a href={`mailto:${c.email}`} className="flex items-center gap-1 hover:text-gold"><Mail className="size-3.5" />{c.email}</a>
            {c.phone && <a href={`tel:${c.phone}`} className="flex items-center gap-1 hover:text-gold"><Phone className="size-3.5" />{c.phone}</a>}
            <span>Joined {date(c.createdAt)}</span>
            {data.lastLoginAt && <span>Last login {dateTime(data.lastLoginAt)}</span>}
          </div>
        </div>
        <div className="flex gap-2"><Badge tone="gold" className="capitalize">{c.role}</Badge>{!data.isActive && <Badge tone="red">Disabled</Badge>}</div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Orders" value={live.length} />
        <StatCard label="Total spent" value={som(spent)} />
        <StatCard label="Average order" value={som(live.length ? spent / live.length : 0)} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <h2 className="mb-3 font-semibold">Order history</h2>
          <Table>
            <thead><tr><Th>Order</Th><Th>Date</Th><Th>Items</Th><Th>Total</Th><Th>Status</Th></tr></thead>
            <tbody>
              {data.orders.map((o) => (
                <tr key={o._id} className="hover:bg-cream/30">
                  <Td><Link to={`/admin/orders/${o._id}`} className="font-mono text-xs font-semibold hover:text-gold">{o.orderNumber || o._id.slice(-8)}</Link></Td>
                  <Td className="whitespace-nowrap text-muted">{date(o.createdAt)}</Td>
                  <Td className="max-w-56 truncate text-muted">{o.items.map((i) => `${i.name} ×${i.quantity}`).join(", ")}</Td>
                  <Td className="whitespace-nowrap font-semibold">{som(o.totalPrice)}</Td>
                  <Td><StatusBadge status={o.status} /></Td>
                </tr>
              ))}
              {data.orders.length === 0 && <tr><Td colSpan={5} className="py-10 text-center text-muted">No orders yet</Td></tr>}
            </tbody>
          </Table>
        </div>
        <div className="space-y-6">
          {c.addresses?.length > 0 && (
            <div className="card space-y-3 p-6 text-sm">
              <h2 className="font-semibold">Addresses</h2>
              {c.addresses.map((a) => <p key={a._id} className="flex gap-2"><MapPin className="mt-0.5 size-4 shrink-0 text-muted" /><span><strong>{a.label}</strong> · {[a.address, a.district, a.city].filter(Boolean).join(", ")}</span></p>)}
            </div>
          )}
          {isAdmin && !isSelf && (
            <div className="card space-y-4 p-6">
              <h2 className="font-semibold">Access</h2>
              <Select label="Role" value={c.role} onChange={(e) => update.mutate({ role: e.target.value })} hint="Staff can manage orders and products. Admins can do everything.">
                <option value="customer">Customer</option><option value="staff">Staff</option><option value="admin">Admin</option>
              </Select>
              <Toggle checked={data.isActive} onChange={(v) => update.mutate({ isActive: v })} label="Account enabled" description="Disabling signs the user out everywhere" />
              <Button variant="danger-soft" size="sm" className="w-full" onClick={() => setConfirmDelete(true)}><Trash2 className="size-4" />Delete account</Button>
            </div>
          )}
        </div>
      </div>
      <ConfirmDialog open={confirmDelete} onClose={() => setConfirmDelete(false)} onConfirm={() => remove.mutate()} loading={remove.isPending} title={`Delete ${c.firstName}'s account?`} confirmLabel="Delete account" danger>
        Their login, saved addresses, wishlist and reviews are removed permanently. Past orders are kept (as guest orders) so your sales history stays correct.
      </ConfirmDialog>
    </div>
  )
}
