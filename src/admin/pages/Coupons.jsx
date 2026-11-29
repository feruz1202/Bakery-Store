import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Plus, Pencil, Trash2, TicketPercent, Copy } from "lucide-react"
import { api } from "../../lib/api"
import { useAuth } from "../../context/AuthContext"
import { useToast } from "../../context/ToastContext"
import { useDocumentTitle } from "../../hooks/queries"
import { date, som } from "../../lib/format"
import { PageHeader, Table, TableSkeleton, Td, Th } from "../components/shared"
import { Badge, Button, ConfirmDialog, EmptyState, Input, Modal, Select, Toggle } from "../../components/ui"

const EMPTY = { code: "", description: "", type: "percent", value: 10, minOrder: 0, maxDiscount: 0, usageLimit: 0, perUserLimit: 0, startsAt: "", expiresAt: "", isActive: true }
const toInputDate = (d) => (d ? new Date(d).toISOString().slice(0, 10) : "")

function couponState(c) {
  const now = Date.now()
  if (!c.isActive) return { tone: "gray", label: "Disabled" }
  if (c.expiresAt && new Date(c.expiresAt) < now) return { tone: "red", label: "Expired" }
  if (c.startsAt && new Date(c.startsAt) > now) return { tone: "blue", label: "Scheduled" }
  if (c.usageLimit && c.usedCount >= c.usageLimit) return { tone: "amber", label: "Used up" }
  return { tone: "green", label: "Active" }
}

export default function Coupons() {
  useDocumentTitle("Coupons")
  const { isAdmin } = useAuth()
  const toast = useToast()
  const qc = useQueryClient()
  const { data, isLoading } = useQuery({ queryKey: ["admin", "coupons"], queryFn: () => api("/admin/coupons") })
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [deleting, setDeleting] = useState(null)
  const set = (k) => (e) => setForm({ ...form, [k]: e?.target ? e.target.value : e })

  const save = useMutation({
    mutationFn: () => {
      const num = (v) => Number(v) || 0
      const body = {
        ...form, value: num(form.value), minOrder: num(form.minOrder), maxDiscount: num(form.maxDiscount), usageLimit: num(form.usageLimit), perUserLimit: num(form.perUserLimit),
        startsAt: form.startsAt ? new Date(form.startsAt + "T00:00:00").toISOString() : null,
        expiresAt: form.expiresAt ? new Date(form.expiresAt + "T23:59:59").toISOString() : null,
      }
      return editing === "new" ? api("/admin/coupons", { method: "POST", body }) : api(`/admin/coupons/${editing._id}`, { method: "PUT", body })
    },
    onSuccess: () => { toast.success("Coupon saved"); setEditing(null); qc.invalidateQueries({ queryKey: ["admin", "coupons"] }) },
    onError: (e) => toast.error(e.message),
  })
  const remove = useMutation({
    mutationFn: (id) => api(`/admin/coupons/${id}`, { method: "DELETE" }),
    onSuccess: () => { toast.success("Coupon deleted"); setDeleting(null); qc.invalidateQueries({ queryKey: ["admin", "coupons"] }) },
  })
  const open = (c) => {
    setEditing(c)
    setForm(c === "new" ? EMPTY : { ...EMPTY, ...c, description: c.description || "", startsAt: toInputDate(c.startsAt), expiresAt: toInputDate(c.expiresAt) })
  }

  return (
    <>
      <PageHeader title="Coupons" subtitle="Discount codes customers can apply at checkout" actions={isAdmin && <Button onClick={() => open("new")}><Plus className="size-4" />New coupon</Button>} />
      <Table>
        <thead><tr><Th>Code</Th><Th>Discount</Th><Th>Conditions</Th><Th>Usage</Th><Th>Valid</Th><Th>Status</Th>{isAdmin && <Th />}</tr></thead>
        {isLoading ? <TableSkeleton cols={7} rows={4} /> : (
          <tbody>
            {data.items.map((c) => {
              const st = couponState(c)
              return (
                <tr key={c._id} className="hover:bg-cream/30">
                  <Td>
                    <button onClick={() => navigator.clipboard?.writeText(c.code).then(() => toast.success("Copied"))} className="flex items-center gap-1.5 font-mono font-semibold hover:text-gold">{c.code}<Copy className="size-3 text-muted" /></button>
                    {c.description && <p className="max-w-52 truncate text-xs text-muted">{c.description}</p>}
                  </Td>
                  <Td className="whitespace-nowrap font-semibold">{c.type === "percent" ? `${c.value}%` : som(c.value)}{c.type === "percent" && c.maxDiscount > 0 && <p className="text-xs font-normal text-muted">max {som(c.maxDiscount)}</p>}</Td>
                  <Td className="text-xs text-muted">{c.minOrder > 0 ? `Min ${som(c.minOrder)}` : "Any order"}{c.perUserLimit > 0 && <><br />{c.perUserLimit}× per customer</>}</Td>
                  <Td className="tabular-nums">{c.usedCount}{c.usageLimit > 0 && ` / ${c.usageLimit}`}</Td>
                  <Td className="whitespace-nowrap text-xs text-muted">{c.startsAt ? date(c.startsAt) : "Now"} → {c.expiresAt ? date(c.expiresAt) : "No end"}</Td>
                  <Td><Badge tone={st.tone}>{st.label}</Badge></Td>
                  {isAdmin && (
                    <Td className="whitespace-nowrap text-right">
                      <button onClick={() => open(c)} className="inline-grid size-8 place-items-center rounded-lg text-muted hover:bg-cream" aria-label="Edit"><Pencil className="size-4" /></button>
                      <button onClick={() => setDeleting(c)} className="inline-grid size-8 place-items-center rounded-lg text-muted hover:bg-red-50 hover:text-red-600" aria-label="Delete"><Trash2 className="size-4" /></button>
                    </Td>
                  )}
                </tr>
              )
            })}
          </tbody>
        )}
      </Table>
      {data?.items.length === 0 && <EmptyState icon={TicketPercent} title="No coupons yet" action={isAdmin && <Button onClick={() => open("new")}>Create your first coupon</Button>} />}

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing === "new" ? "New coupon" : `Edit ${editing?.code}`} size="lg"
        footer={<><Button variant="ghost" onClick={() => setEditing(null)}>Cancel</Button><Button loading={save.isPending} onClick={() => save.mutate()}>Save coupon</Button></>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Code" required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase().replace(/\s/g, "") })} placeholder="SUMMER15" className="font-mono" />
          <Input label="Description" value={form.description} onChange={set("description")} placeholder="Shown to staff only" />
          <Select label="Type" value={form.type} onChange={set("type")}><option value="percent">Percentage off</option><option value="fixed">Fixed amount off</option></Select>
          <Input label={form.type === "percent" ? "Percent off" : "Amount off (so'm)"} type="number" min="1" max={form.type === "percent" ? 100 : undefined} value={form.value} onChange={set("value")} />
          <Input label="Minimum order (so'm)" type="number" min="0" value={form.minOrder} onChange={set("minOrder")} hint="0 = no minimum" />
          {form.type === "percent" && <Input label="Max discount (so'm)" type="number" min="0" value={form.maxDiscount} onChange={set("maxDiscount")} hint="0 = no cap" />}
          <Input label="Total uses allowed" type="number" min="0" value={form.usageLimit} onChange={set("usageLimit")} hint="0 = unlimited" />
          <Input label="Uses per customer" type="number" min="0" value={form.perUserLimit} onChange={set("perUserLimit")} hint="0 = unlimited" />
          <Input label="Starts" type="date" value={form.startsAt} onChange={set("startsAt")} />
          <Input label="Expires" type="date" value={form.expiresAt} onChange={set("expiresAt")} />
          <div className="sm:col-span-2"><Toggle checked={form.isActive} onChange={(v) => setForm({ ...form, isActive: v })} label="Active" description="Disabled coupons can't be used" /></div>
        </div>
      </Modal>
      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={() => remove.mutate(deleting._id)} loading={remove.isPending} title={`Delete ${deleting?.code}?`} confirmLabel="Delete" danger>
        Past orders keep their discount. Consider disabling instead if you may reuse it.
      </ConfirmDialog>
    </>
  )
}
