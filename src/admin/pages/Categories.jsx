import { useState } from "react"
import { Link } from "react-router-dom"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { Plus, Pencil, Trash2, Tags } from "lucide-react"
import { api, imageUrl } from "../../lib/api"
import { useAuth } from "../../context/AuthContext"
import { useToast } from "../../context/ToastContext"
import { useAdminCategories, useDocumentTitle } from "../../hooks/queries"
import { ImageUploader, PageHeader, Table, TableSkeleton, Td, Th } from "../components/shared"
import { Badge, Button, ConfirmDialog, EmptyState, Input, Modal, Textarea, Toggle } from "../../components/ui"

const EMPTY = { name: "", slug: "", description: "", image: "", sortOrder: 0, isActive: true }

export default function Categories() {
  useDocumentTitle("Categories")
  const { isAdmin } = useAuth()
  const toast = useToast()
  const qc = useQueryClient()
  const { data, isLoading } = useAdminCategories()
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [deleting, setDeleting] = useState(null)

  const refresh = () => { qc.invalidateQueries({ queryKey: ["admin", "categories"] }); qc.invalidateQueries({ queryKey: ["categories"] }) }
  const save = useMutation({
    mutationFn: () => {
      const body = { ...form, sortOrder: Number(form.sortOrder) || 0 }
      return editing === "new" ? api("/admin/categories", { method: "POST", body }) : api(`/admin/categories/${editing._id}`, { method: "PUT", body })
    },
    onSuccess: () => { toast.success("Category saved"); setEditing(null); refresh() },
    onError: (e) => toast.error(e.message),
  })
  const remove = useMutation({
    mutationFn: (id) => api(`/admin/categories/${id}`, { method: "DELETE" }),
    onSuccess: () => { toast.success("Category deleted"); setDeleting(null); refresh() },
    onError: (e) => { toast.error(e.message); setDeleting(null) },
  })
  const open = (c) => { setEditing(c); setForm(c === "new" ? EMPTY : { name: c.name, slug: c.slug, description: c.description || "", image: c.image || "", sortOrder: c.sortOrder || 0, isActive: c.isActive }) }

  return (
    <>
      <PageHeader title="Categories" subtitle="Organise how products appear in the shop" actions={isAdmin && <Button onClick={() => open("new")}><Plus className="size-4" />Add category</Button>} />
      <Table>
        <thead><tr><Th>Category</Th><Th>Slug</Th><Th>Products</Th><Th>Order</Th><Th>Status</Th>{isAdmin && <Th className="text-right">Actions</Th>}</tr></thead>
        {isLoading ? <TableSkeleton cols={6} rows={5} /> : (
          <tbody>
            {data.map((c) => (
              <tr key={c._id} className="hover:bg-cream/30">
                <Td><div className="flex items-center gap-3">{c.image ? <img src={imageUrl(c.image)} alt="" className="size-10 rounded-lg object-cover" /> : <span className="grid size-10 place-items-center rounded-lg bg-cream"><Tags className="size-4 text-muted" /></span>}<div><p className="font-medium">{c.name}</p>{c.description && <p className="max-w-xs truncate text-xs text-muted">{c.description}</p>}</div></div></Td>
                <Td className="font-mono text-xs">{c.slug}</Td>
                <Td><Link to={`/admin/products`} className="hover:text-gold">{c.productCount}</Link></Td>
                <Td>{c.sortOrder}</Td>
                <Td>{c.isActive ? <Badge tone="green">Visible</Badge> : <Badge tone="gray">Hidden</Badge>}</Td>
                {isAdmin && (
                  <Td className="text-right">
                    <button onClick={() => open(c)} className="inline-grid size-8 place-items-center rounded-lg text-muted hover:bg-cream" aria-label="Edit"><Pencil className="size-4" /></button>
                    <button onClick={() => setDeleting(c)} className="inline-grid size-8 place-items-center rounded-lg text-muted hover:bg-red-50 hover:text-red-600" aria-label="Delete"><Trash2 className="size-4" /></button>
                  </Td>
                )}
              </tr>
            ))}
          </tbody>
        )}
      </Table>
      {data?.length === 0 && <EmptyState icon={Tags} title="No categories yet" />}

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing === "new" ? "New category" : "Edit category"}
        footer={<><Button variant="ghost" onClick={() => setEditing(null)}>Cancel</Button><Button loading={save.isPending} onClick={() => save.mutate()}>Save</Button></>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Input label="URL slug" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} hint={editing !== "new" ? "Changing this updates all products in it" : "Auto-generated if blank"} />
          <Textarea className="sm:col-span-2" label="Description" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={300} />
          <Input label="Sort order" type="number" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: e.target.value })} />
          <div className="flex items-end pb-2"><Toggle checked={form.isActive} onChange={(v) => setForm({ ...form, isActive: v })} label="Visible in shop" /></div>
          <div className="sm:col-span-2"><ImageUploader label="Cover image" value={form.image} onChange={(v) => setForm({ ...form, image: v })} /></div>
        </div>
      </Modal>
      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={() => remove.mutate(deleting._id)} loading={remove.isPending} title={`Delete ${deleting?.name}?`} confirmLabel="Delete" danger>
        Categories that still contain products can't be deleted.
      </ConfirmDialog>
    </>
  )
}
