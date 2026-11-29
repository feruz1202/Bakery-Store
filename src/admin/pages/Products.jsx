import { useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Plus, Pencil, Trash2, Star, Eye, EyeOff, Minus, Package, ExternalLink } from "lucide-react"
import { api, imageUrl } from "../../lib/api"
import { useAuth } from "../../context/AuthContext"
import { useToast } from "../../context/ToastContext"
import { useAdminCategories as useCategories, useDebounced, useDocumentTitle } from "../../hooks/queries"
import { cn, som } from "../../lib/format"
import { PageHeader, SearchInput, Table, TableSkeleton, Tabs, Td, Th } from "../components/shared"
import { Badge, Button, ConfirmDialog, EmptyState, ErrorState, Pagination } from "../../components/ui"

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
  const remove = useMutation({
    mutationFn: (id) => api(`/admin/products/${id}`, { method: "DELETE" }),
    onSuccess: (d) => { toast.success(d.message); setDeleting(null); qc.invalidateQueries({ queryKey: ["admin", "products"] }) },
    onError: (e) => toast.error(e.message),
  })

  return (
    <>
      <PageHeader title="Products" subtitle={data ? `${data.meta.total} products` : " "} actions={<Button to="/admin/products/new"><Plus className="size-4" />Add product</Button>} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1) }} placeholder="Search products" className="min-w-56 flex-1" />
        <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1) }} className="input h-10 w-auto" aria-label="Filter by category">
          <option value="all">All categories</option>
          {cats.data?.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select>
        <Tabs value={stock} onChange={(v) => { setParams(v === "all" ? {} : { stock: v }); setPage(1) }} options={[{ value: "all", label: "All" }, { value: "low", label: "Low stock" }, { value: "out", label: "Out of stock" }]} />
      </div>

      {isError ? <ErrorState error={error} onRetry={refetch} /> : (
        <>
          <Table>
            <thead><tr><Th>Product</Th><Th>Category</Th><Th>Price</Th><Th>Stock</Th><Th>Sold</Th><Th>Status</Th><Th className="text-right">Actions</Th></tr></thead>
            {isLoading ? <TableSkeleton cols={7} /> : (
              <tbody>
                {data.items.map((p) => (
                  <tr key={p._id} className={cn("hover:bg-cream/30", p.isActive === false && "opacity-60")}>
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

      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={() => remove.mutate(deleting._id)} loading={remove.isPending} title={`Delete ${deleting?.name}?`} confirmLabel="Delete" danger>
        If this product appears in past orders it will be hidden from the shop instead, so order history stays intact.
      </ConfirmDialog>
    </>
  )
}
