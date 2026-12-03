import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Plus, Pencil, Trash2, UserCog, Phone, KeyRound, ShieldCheck } from "lucide-react"
import { api } from "../../lib/api"
import { useAuth } from "../../context/AuthContext"
import { useToast } from "../../context/ToastContext"
import { useDocumentTitle } from "../../hooks/queries"
import { relTime } from "../../lib/format"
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
      <p className="mb-4 text-sm text-muted">Your bakery's team directory (no login needed). Dashboard logins are managed further down.</p>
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

      <DashboardAccounts />
    </>
  )
}

const NEW_ACCOUNT = { firstName: "", lastName: "", email: "", password: "", role: "staff" }

function DashboardAccounts() {
  const { isAdmin, user: me } = useAuth()
  const toast = useToast()
  const qc = useQueryClient()
  const { data, isLoading } = useQuery({ queryKey: ["admin", "users"], queryFn: () => api("/admin/users") })
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState(NEW_ACCOUNT)
  const [pwFor, setPwFor] = useState(null)
  const [pw, setPw] = useState("")
  const refresh = () => qc.invalidateQueries({ queryKey: ["admin", "users"] })

  const create = useMutation({
    mutationFn: () => api("/admin/users", { method: "POST", body: form }),
    onSuccess: () => { toast.success(`Account created — they can sign in at /admin/login`); setAdding(false); setForm(NEW_ACCOUNT); refresh() },
    onError: (e) => toast.error(e.message),
  })
  const update = useMutation({
    mutationFn: ({ id, body }) => api(`/admin/customers/${id}`, { method: "PATCH", body }),
    onSuccess: () => { toast.success("Account updated"); refresh() },
    onError: (e) => toast.error(e.message),
  })
  const setPassword = useMutation({
    mutationFn: () => api(`/admin/users/${pwFor._id}/password`, { method: "PUT", body: { password: pw } }),
    onSuccess: (d) => { toast.success(d.message); setPwFor(null); setPw("") },
    onError: (e) => toast.error(e.message),
  })
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  return (
    <section className="mt-12">
      <PageHeader title="Dashboard logins" subtitle="People who can sign in to this admin panel. Staff handle orders, products, reviews and messages; admins can do everything." actions={isAdmin && <Button onClick={() => setAdding(true)}><Plus className="size-4" />New login</Button>} />
      <Table>
        <thead><tr><Th>Name</Th><Th>Email</Th><Th>Role</Th><Th>Last sign-in</Th><Th>Status</Th>{isAdmin && <Th />}</tr></thead>
        {isLoading ? <TableSkeleton cols={6} rows={2} /> : (
          <tbody>
            {data?.items.map((u) => {
              const self = u._id === me._id
              return (
                <tr key={u._id} className="hover:bg-cream/30">
                  <Td className="font-medium"><span className="flex items-center gap-2"><ShieldCheck className={u.role === "admin" ? "size-4 text-gold" : "size-4 text-sky-600"} />{u.firstName} {u.lastName}{self && <span className="text-xs text-muted">(you)</span>}</span></Td>
                  <Td className="text-muted">{u.email}</Td>
                  <Td>
                    {isAdmin && !self ? (
                      <select value={u.role} onChange={(e) => update.mutate({ id: u._id, body: { role: e.target.value } })} className="input h-9 w-auto py-0" aria-label={`Role for ${u.email}`}>
                        <option value="staff">Staff</option><option value="admin">Admin</option><option value="customer">Remove access</option>
                      </select>
                    ) : <Badge tone={u.role === "admin" ? "gold" : "blue"} className="capitalize">{u.role}</Badge>}
                  </Td>
                  <Td className="text-muted">{u.lastLoginAt ? relTime(u.lastLoginAt) : "Never"}</Td>
                  <Td>{u.isActive === false ? <Badge tone="gray">Disabled</Badge> : <Badge tone="green">Active</Badge>}</Td>
                  {isAdmin && (
                    <Td className="whitespace-nowrap text-right">
                      {!self && <Button size="sm" variant="ghost" onClick={() => setPwFor(u)}><KeyRound className="size-4" />Set password</Button>}
                      {!self && <Button size="sm" variant="ghost" onClick={() => update.mutate({ id: u._id, body: { isActive: u.isActive === false } })}>{u.isActive === false ? "Enable" : "Disable"}</Button>}
                    </Td>
                  )}
                </tr>
              )
            })}
          </tbody>
        )}
      </Table>

      <Modal open={adding} onClose={() => setAdding(false)} title="New dashboard login"
        footer={<><Button variant="ghost" onClick={() => setAdding(false)}>Cancel</Button><Button loading={create.isPending} onClick={() => create.mutate()}>Create login</Button></>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="First name" required value={form.firstName} onChange={set("firstName")} />
          <Input label="Last name" required value={form.lastName} onChange={set("lastName")} />
          <Input className="sm:col-span-2" label="Email" type="email" required value={form.email} onChange={set("email")} />
          <Input label="Temporary password" type="text" autoComplete="new-password" required value={form.password} onChange={set("password")} hint="8+ characters with a letter and a number. Ask them to change it after signing in." />
          <Select label="Role" value={form.role} onChange={set("role")}><option value="staff">Staff</option><option value="admin">Admin (full control)</option></Select>
        </div>
      </Modal>

      <Modal open={Boolean(pwFor)} onClose={() => setPwFor(null)} title={`New password for ${pwFor?.firstName || ""}`} size="sm"
        footer={<><Button variant="ghost" onClick={() => setPwFor(null)}>Cancel</Button><Button loading={setPassword.isPending} onClick={() => setPassword.mutate()}>Save password</Button></>}>
        <Input label="New password" type="text" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} hint="They'll be signed out everywhere and must use the new password." />
      </Modal>
    </section>
  )
}
