import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Plus, Pencil, Trash2, UserCog, Phone } from "lucide-react"
import { api } from "../../lib/api"
import { useAuth } from "../../context/AuthContext"
import { useToast } from "../../context/ToastContext"
import { useDocumentTitle } from "../../hooks/queries"
import { PageHeader, Table, TableSkeleton, Td, Th } from "../components/shared"
import { Badge, Button, ConfirmDialog, EmptyState, Input, Modal, Select } from "../../components/ui"

const EMPTY = { firstName: "", lastName: "", role: "Baker", shift: "Morning (5AM–1PM)", phone: "", status: "active" }
const ROLES = ["Head Baker", "Baker", "Pastry Chef", "Cake Designer", "Cashier", "Courier", "Manager", "Cleaner"]
const SHIFTS = ["Early (3AM–11AM)", "Morning (5AM–1PM)", "Day (9AM–5PM)", "Evening (1PM–9PM)"]

export default function Staff() {
  useDocumentTitle("Staff")
  const { isAdmin } = useAuth()
  const toast = useToast()
  const qc = useQueryClient()
  const { data, isLoading } = useQuery({ queryKey: ["admin", "staff"], queryFn: () => api("/admin/staff") })
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [deleting, setDeleting] = useState(null)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const save = useMutation({
    mutationFn: () => (editing === "new" ? api("/admin/staff", { method: "POST", body: form }) : api(`/admin/staff/${editing._id}`, { method: "PUT", body: form })),
    onSuccess: () => { toast.success("Staff member saved"); setEditing(null); qc.invalidateQueries({ queryKey: ["admin", "staff"] }) },
    onError: (e) => toast.error(e.message),
  })
  const remove = useMutation({
    mutationFn: (id) => api(`/admin/staff/${id}`, { method: "DELETE" }),
    onSuccess: () => { toast.success("Removed"); setDeleting(null); qc.invalidateQueries({ queryKey: ["admin", "staff"] }) },
  })
  const open = (m) => { setEditing(m); setForm(m === "new" ? EMPTY : { firstName: m.firstName, lastName: m.lastName, role: m.role, shift: m.shift, phone: m.phone, status: m.status }) }
  const items = data?.items || []
  const onShift = items.filter((m) => m.status === "active").length

  return (
    <>
      <PageHeader title="Staff roster" subtitle={`${items.length} team members · ${onShift} active`} actions={isAdmin && <Button onClick={() => open("new")}><Plus className="size-4" />Add member</Button>} />
      <p className="mb-4 text-sm text-muted">This is your bakery's team directory. To give someone dashboard access, open their account under <strong>Customers</strong> and change their role to Staff.</p>
      <Table>
        <thead><tr><Th>Name</Th><Th>Role</Th><Th>Shift</Th><Th>Phone</Th><Th>Status</Th>{isAdmin && <Th />}</tr></thead>
        {isLoading ? <TableSkeleton cols={6} rows={4} /> : (
          <tbody>
            {items.map((m) => (
              <tr key={m._id} className="hover:bg-cream/30">
                <Td><div className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-full bg-cream text-sm font-bold">{m.firstName[0]}{m.lastName[0]}</span><span className="font-medium">{m.firstName} {m.lastName}</span></div></Td>
                <Td>{m.role}</Td>
                <Td className="text-muted">{m.shift}</Td>
                <Td><a href={`tel:${m.phone}`} className="flex items-center gap-1 hover:text-gold"><Phone className="size-3.5" />{m.phone}</a></Td>
                <Td>{m.status === "active" ? <Badge tone="green">Active</Badge> : <Badge tone="gray">Off</Badge>}</Td>
                {isAdmin && (
                  <Td className="whitespace-nowrap text-right">
                    <button onClick={() => open(m)} className="inline-grid size-8 place-items-center rounded-lg text-muted hover:bg-cream" aria-label="Edit"><Pencil className="size-4" /></button>
                    <button onClick={() => setDeleting(m)} className="inline-grid size-8 place-items-center rounded-lg text-muted hover:bg-red-50 hover:text-red-600" aria-label="Remove"><Trash2 className="size-4" /></button>
                  </Td>
                )}
              </tr>
            ))}
          </tbody>
        )}
      </Table>
      {!isLoading && items.length === 0 && <EmptyState icon={UserCog} title="No staff yet" />}

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing === "new" ? "Add team member" : "Edit team member"}
        footer={<><Button variant="ghost" onClick={() => setEditing(null)}>Cancel</Button><Button loading={save.isPending} onClick={() => save.mutate()}>Save</Button></>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="First name" required value={form.firstName} onChange={set("firstName")} />
          <Input label="Last name" required value={form.lastName} onChange={set("lastName")} />
          <div><Input label="Role" list="staff-roles" value={form.role} onChange={set("role")} /><datalist id="staff-roles">{ROLES.map((r) => <option key={r} value={r} />)}</datalist></div>
          <div><Input label="Shift" list="staff-shifts" value={form.shift} onChange={set("shift")} /><datalist id="staff-shifts">{SHIFTS.map((r) => <option key={r} value={r} />)}</datalist></div>
          <Input label="Phone" type="tel" required value={form.phone} onChange={set("phone")} />
          <Select label="Status" value={form.status} onChange={set("status")}><option value="active">Active</option><option value="off">Off / on leave</option></Select>
        </div>
      </Modal>
      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={() => remove.mutate(deleting._id)} loading={remove.isPending} title={`Remove ${deleting?.firstName}?`} confirmLabel="Remove" danger>
        They'll be removed from the roster.
      </ConfirmDialog>
    </>
  )
}
