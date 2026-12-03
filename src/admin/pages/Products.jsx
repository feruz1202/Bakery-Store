import { useState } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Plus, Pencil, Trash2, Star, Eye, EyeOff, Minus, Package, ExternalLink, Copy } from "lucide-react"
import { api, imageUrl } from "../../lib/api"
import { useAuth } from "../../context/AuthContext"
import { useToast } from "../../context/ToastContext"
import { useAdminCategories as useCategories, useDebounced, useDocumentTitle } from "../../hooks/queries"
import { cn, som } from "../../lib/format"
import { BulkBar, Check, ExportMenu, PageHeader, SearchInput, Table, TableSkeleton, Tabs, Td, Th } from "../components/shared"
import { useSelection } from "../../hooks/useSelection"
import { Badge, Button, ConfirmDialog, EmptyState, ErrorState, Input, Modal, Pagination, Select } from "../../components/ui"

function StockCell({ p }) {
  const qc = useQueryClient()
  const toast = useToast()
  const m = useMutation({
    mutationFn: (adjust) => api(`/admin/products/${p._id}/stock`, { method: "PATCH", body: { adjust } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "products"] }),
    onError: (e) => toast.error(e.message),
  })
  const low = p.stock <= (p.lowStockThreshold ?? 5)
  return (
    <div className="flex items-center gap-1">
      <button disabled={p.stock <= 0 || m.isPending} onClick={() => m.mutate(-1)} className="grid size-7 place-items-center rounded-md hover:bg-cream disabled:opacity-30" aria-label="Decrease stock"><Minus className="size-3.5" /></button>
      <span className={cn("w-9 text-center font-semibold tabular-nums", p.stock === 0 ? "text-red-600" : low && "text-amber-600")}>{p.stock}</span>
      <button disabled={m.isPending} onClick={() => m.mutate(1)} className="grid size-7 place-items-center rounded-md hover:bg-cream" aria-label="Increase stock"><Plus className="size-3.5" /></button>
      <button disabled={m.isPending} onClick={() => m.mutate(10)} className="ml-1 rounded-md px-1.5 py-0.5 text-xs font-semibold text-muted hover:bg-cream" aria-label="Add 10">+10</button>
    </div>
  )
}

export default function Products() {
  useDocumentTitle("Products")
  const { isAdmin } = useAuth()
  const toast = useToast()
  const qc = useQueryClient()
  const cats = useCategories()
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState("")
  const dq = useDebounced(q)
  const [category, setCategory] = useState("all")
  const [page, setPage] = useState(1)
  const [deleting, setDeleting] = useState(null)
  const stock = params.get("stock") || "all"

  const filters = { q: dq, category, stock, page, limit: 25 }
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["admin", "products", filters],
    queryFn: () => api("/admin/products", { params: filters }),
    placeholderData: keepPreviousData,
  })

  const patch = useMutation({
    mutationFn: ({ id, body }) => api(`/admin/products/${id}`, { method: "PATCH", body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "products"] }),
    onError: (e) => toast.error(e.message),
  })
  const navigate = useNavigate()
  const sel = useSelection(data?.items)
  const [bulkDialog, setBulkDialog] = useState(null) // "price" | "stock" | "category" | "delete"
  const [bulkValue, setBulkValue] = useState("")
  const bulk = useMutation({
    mutationFn: (body) => api("/admin/products/bulk", { method: "POST", body: { ids: sel.ids, ...body } }),
    onSuccess: (d) => { toast.success(d.message); sel.clear(); setBulkDialog(null); setBulkValue(""); qc.invalidateQueries({ queryKey: ["admin", "products"] }) },
    onError: (e) => toast.error(e.message),
  })
  const runBulkDialog = () => {
    if (bulkDialog === "price") return bulk.mutate({ action: "price", percent: Number(bulkValue) })
    if (bulkDialog === "stock") return bulk.mutate({ action: "stock", stock: Number(bulkValue) })
    if (bulkDialog === "category") return bulk.mutate({ action: "category", category: bulkValue })
    if (bulkDialog === "delete") return bulk.mutate({ action: "delete" })
  }
  const duplicate = useMutation({
    mutationFn: (id) => api(`/admin/products/${id}/duplicate`, { method: "POST" }),
    onSuccess: (d) => { toast.success("Copy created (hidden until you publish it)"); qc.invalidateQueries({ queryKey: ["admin", "products"] }); navigate(`/admin/products/${d.product._id}`) },
    onError: (e) => toast.error(e.message),
  })
  const remove = useMutation({
    mutationFn: (id) => api(`/admin/products/${id}`, { method: "DELETE" }),
    onSuccess: (d) => { toast.success(d.message); setDeleting(null); qc.invalidateQueries({ queryKey: ["admin", "products"] }) },
    onError: (e) => toast.error(e.message),
  })

  return (
    <>
      <PageHeader title="Products" subtitle={data ? `${data.meta.total} products` : " "} actions={<><ExportMenu path="/admin/reports/products" name="products" /><Button to="/admin/products/new"><Plus className="size-4" />Add product</Button></>} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1) }} placeholder="Search products" className="min-w-56 flex-1" />
        <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1) }} className="input h-10 w-auto" aria-label="Filter by category">
          <option value="all">All categories</option>
          {cats.data?.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select>
        <Tabs value={stock} onChange={(v) => { setParams(v === "all" ? {} : { stock: v }); setPage(1) }} options={[{ value: "all", label: "All" }, { value: "low", label: "Low stock" }, { value: "out", label: "Out of stock" }]} />
      </div>

      <BulkBar count={sel.count} onClear={sel.clear}>
        {[["show", "Show"], ["hide", "Hide"], ["feature", "Feature"], ["unfeature", "Unfeature"], ["unavailable", "Mark unavailable"], ["available", "Mark available"]].map(([action, label]) => (
          <Button key={action} size="sm" variant="soft" loading={bulk.isPending && bulk.variables?.action === action} onClick={() => bulk.mutate({ action })}>{label}</Button>
        ))}
        <Button size="sm" variant="soft" onClick={() => { setBulkDialog("price"); setBulkValue("10") }}>Change price</Button>
        <Button size="sm" variant="soft" onClick={() => { setBulkDialog("stock"); setBulkValue("") }}>Set stock</Button>
        <Button size="sm" variant="soft" onClick={() => { setBulkDialog("category"); setBulkValue(cats.data?.[0]?.slug || "") }}>Move to category</Button>
        {isAdmin && <Button size="sm" variant="danger" onClick={() => setBulkDialog("delete")}><Trash2 className="size-4" />Delete</Button>}
      </BulkBar>

      {isError ? <ErrorState error={error} onRetry={refetch} /> : (
        <>
          <Table>
            <thead><tr><Th className="w-10"><Check label="Select all on this page" checked={sel.all} indeterminate={sel.some} onChange={sel.toggleAll} /></Th><Th>Product</Th><Th>Category</Th><Th>Price</Th><Th>Stock</Th><Th>Sold</Th><Th>Status</Th><Th className="text-right">Actions</Th></tr></thead>
            {isLoading ? <TableSkeleton cols={8} /> : (
              <tbody>
                {data.items.map((p) => (
                  <tr key={p._id} className={cn("hover:bg-cream/30", p.isActive === false && "opacity-60", sel.has(p._id) && "bg-honey/10")}>
                    <Td><Check label={`Select ${p.name}`} checked={sel.has(p._id)} onChange={(on) => sel.toggle(p._id, on)} /></Td>
                    <Td>
                      <Link to={`/admin/products/${p._id}`} className="flex items-center gap-3">
                        <img src={imageUrl(p.image)} alt="" className="size-11 shrink-0 rounded-lg object-cover" />
                        <div className="min-w-0"><p className="truncate font-medium hover:text-gold">{p.name}</p>{p.badge && <p className="text-xs text-muted">{p.badge}</p>}</div>
                      </Link>
                    </Td>
                    <Td className="capitalize">{p.category}</Td>
                    <Td className="whitespace-nowrap">{som(p.price)}{p.compareAtPrice > p.price && <p className="text-xs text-muted line-through">{som(p.compareAtPrice)}</p>}</Td>
                    <Td><StockCell p={p} /></Td>
                    <Td className="tabular-nums">{p.soldCount || 0}</Td>
                    <Td>
                      <div className="flex flex-wrap gap-1">
                        {p.isActive === false ? <Badge tone="gray">Hidden</Badge> : !p.inStock ? <Badge tone="red">Unavailable</Badge> : p.stock === 0 ? <Badge tone="red">Sold out</Badge> : <Badge tone="green">Live</Badge>}
                        {p.isFeatured && <Badge tone="gold">Featured</Badge>}
                      </div>
                    </Td>
                    <Td>
                      <div className="flex justify-end gap-0.5">
                        <button title={p.isFeatured ? "Unfeature" : "Feature on homepage"} onClick={() => patch.mutate({ id: p._id, body: { isFeatured: !p.isFeatured } })} className="grid size-8 place-items-center rounded-lg hover:bg-cream"><Star className={cn("size-4", p.isFeatured ? "fill-gold text-gold" : "text-muted")} /></button>
                        <button title={p.isActive === false ? "Show in shop" : "Hide from shop"} onClick={() => patch.mutate({ id: p._id, body: { isActive: p.isActive === false } })} className="grid size-8 place-items-center rounded-lg text-muted hover:bg-cream">{p.isActive === false ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button>
                        <a title="View in store" href={`/product/${p.slug || p._id}`} target="_blank" rel="noreferrer" className="grid size-8 place-items-center rounded-lg text-muted hover:bg-cream"><ExternalLink className="size-4" /></a>
                        <button title="Duplicate" onClick={() => duplicate.mutate(p._id)} disabled={duplicate.isPending} className="grid size-8 place-items-center rounded-lg text-muted hover:bg-cream"><Copy className="size-4" /></button>
                        <Link title="Edit" to={`/admin/products/${p._id}`} className="grid size-8 place-items-center rounded-lg text-muted hover:bg-cream"><Pencil className="size-4" /></Link>
                        {isAdmin && <button title="Delete" onClick={() => setDeleting(p)} className="grid size-8 place-items-center rounded-lg text-muted hover:bg-red-50 hover:text-red-600"><Trash2 className="size-4" /></button>}
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            )}
          </Table>
          {data?.items.length === 0 && <EmptyState icon={Package} title="No products found" action={<Button to="/admin/products/new">Add a product</Button>} />}
          <div className="mt-6"><Pagination page={page} pages={data?.meta.pages} onChange={setPage} /></div>
        </>
      )}

      <Modal
        open={Boolean(bulkDialog)}
        onClose={() => setBulkDialog(null)}
        size="sm"
        title={{ price: "Change prices", stock: "Set stock", category: "Move to category", delete: `Delete ${sel.count} products?` }[bulkDialog]}
        footer={<><Button variant="ghost" onClick={() => setBulkDialog(null)}>Cancel</Button><Button variant={bulkDialog === "delete" ? "danger" : "primary"} loading={bulk.isPending} onClick={runBulkDialog}>{bulkDialog === "delete" ? "Delete" : "Apply"} to {sel.count}</Button></>}
      >
        {bulkDialog === "price" && <Input label="Change by (%)" type="number" min="-90" max="500" value={bulkValue} onChange={(e) => setBulkValue(e.target.value)} hint="10 = raise by 10%, -15 = lower by 15%. New prices are rounded to the nearest 500 so'm." />}
        {bulkDialog === "stock" && <Input label="Stock for each product" type="number" min="0" value={bulkValue} onChange={(e) => setBulkValue(e.target.value)} hint="Handy for the morning bake: set today's quantities in one go." />}
        {bulkDialog === "category" && <Select label="Category" value={bulkValue} onChange={(e) => setBulkValue(e.target.value)}>{cats.data?.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</Select>}
        {bulkDialog === "delete" && <p className="text-sm text-muted">Products that appear in past orders are hidden instead of deleted, so your order history stays intact.</p>}
      </Modal>

      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={() => remove.mutate(deleting._id)} loading={remove.isPending} title={`Delete ${deleting?.name}?`} confirmLabel="Delete" danger>
        If this product appears in past orders it will be hidden from the shop instead, so order history stays intact.
      </ConfirmDialog>
    </>
  )
}
