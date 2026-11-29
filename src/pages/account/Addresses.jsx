import { useState } from "react"
import { useMutation } from "@tanstack/react-query"
import { MapPin, Plus, Pencil, Trash2 } from "lucide-react"
import { api } from "../../lib/api"
import { useAuth } from "../../context/AuthContext"
import { useToast } from "../../context/ToastContext"
import { useDocumentTitle } from "../../hooks/queries"
import { Badge, Button, EmptyState, Input, Modal } from "../../components/ui"

const EMPTY = { label: "Home", address: "", city: "Tashkent", district: "", phone: "", isDefault: false }

export default function Addresses() {
  useDocumentTitle("Addresses")
  const { user, setUser } = useAuth()
  const toast = useToast()
  const [editing, setEditing] = useState(null) // null | "new" | address
  const [form, setForm] = useState(EMPTY)

  const save = useMutation({
    mutationFn: () =>
      editing === "new"
        ? api("/auth/me/addresses", { method: "POST", body: form })
        : api(`/auth/me/addresses/${editing._id}`, { method: "PUT", body: form }),
    onSuccess: (d) => { setUser(d.user); setEditing(null); toast.success("Address saved") },
    onError: (e) => toast.error(e.message),
  })
  const remove = useMutation({
    mutationFn: (id) => api(`/auth/me/addresses/${id}`, { method: "DELETE" }),
    onSuccess: (d) => { setUser(d.user); toast.success("Address removed") },
  })
  const makeDefault = useMutation({
    mutationFn: (a) => api(`/auth/me/addresses/${a._id}`, { method: "PUT", body: { label: a.label, address: a.address, city: a.city, district: a.district, phone: a.phone, isDefault: true } }),
    onSuccess: (d) => setUser(d.user),
  })

  const open = (a) => {
    setEditing(a)
    setForm(a === "new" ? EMPTY : { label: a.label || "", address: a.address, city: a.city, district: a.district || "", phone: a.phone || "", isDefault: a.isDefault })
  }
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <h2 className="h-display text-xl">Saved addresses</h2>
        {user.addresses.length > 0 && <Button size="sm" onClick={() => open("new")}><Plus className="size-4" />Add address</Button>}
      </div>
      {user.addresses.length === 0 ? (
        <EmptyState icon={MapPin} title="No saved addresses" action={<Button onClick={() => open("new")}><Plus className="size-4" />Add address</Button>}>Save an address to check out in seconds.</EmptyState>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {user.addresses.map((a) => (
            <div key={a._id} className="card p-5">
              <div className="flex items-center justify-between">
                <p className="font-semibold">{a.label || "Address"}</p>
                {a.isDefault && <Badge tone="gold">Default</Badge>}
              </div>
              <p className="mt-2 text-sm">{a.address}</p>
              <p className="text-sm text-muted">{[a.district, a.city].filter(Boolean).join(", ")}</p>
              {a.phone && <p className="text-sm text-muted">{a.phone}</p>}
              <div className="mt-4 flex gap-1">
                <Button size="sm" variant="ghost" onClick={() => open(a)}><Pencil className="size-3.5" />Edit</Button>
                {!a.isDefault && <Button size="sm" variant="ghost" onClick={() => makeDefault.mutate(a)}>Set default</Button>}
                <Button size="sm" variant="ghost" className="ml-auto text-red-600" onClick={() => remove.mutate(a._id)} aria-label="Delete address"><Trash2 className="size-3.5" /></Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing === "new" ? "New address" : "Edit address"}
        footer={<><Button variant="ghost" onClick={() => setEditing(null)}>Cancel</Button><Button loading={save.isPending} onClick={() => save.mutate()}>Save address</Button></>}>
        <form onSubmit={(e) => { e.preventDefault(); save.mutate() }} className="grid gap-4 sm:grid-cols-2">
          <Input label="Label" placeholder="Home, Office…" value={form.label} onChange={set("label")} />
          <Input label="Phone" type="tel" value={form.phone} onChange={set("phone")} />
          <Input className="sm:col-span-2" label="Street address" required value={form.address} onChange={set("address")} />
          <Input label="City" required value={form.city} onChange={set("city")} />
          <Input label="District" value={form.district} onChange={set("district")} />
          <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" className="size-4 accent-[#3b2314]" checked={form.isDefault} onChange={(e) => setForm({ ...form, isDefault: e.target.checked })} />Use as default address</label>
        </form>
      </Modal>
    </div>
  )
}
