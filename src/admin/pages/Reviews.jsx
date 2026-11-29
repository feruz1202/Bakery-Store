import { useState } from "react"
import { Link } from "react-router-dom"
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Eye, EyeOff, Trash2, Star, BadgeCheck } from "lucide-react"
import { api, imageUrl } from "../../lib/api"
import { useToast } from "../../context/ToastContext"
import { useDocumentTitle } from "../../hooks/queries"
import { relTime } from "../../lib/format"
import { PageHeader, Tabs } from "../components/shared"
import { Badge, Button, ConfirmDialog, EmptyState, Pagination, Skeleton, Stars } from "../../components/ui"

export default function Reviews() {
  useDocumentTitle("Reviews")
  const toast = useToast()
  const qc = useQueryClient()
  const [status, setStatus] = useState("all")
  const [page, setPage] = useState(1)
  const [deleting, setDeleting] = useState(null)
  const { data, isLoading } = useQuery({
    queryKey: ["admin", "reviews", status, page],
    queryFn: () => api("/admin/reviews", { params: { status, page } }),
    placeholderData: keepPreviousData,
  })
  const refresh = () => qc.invalidateQueries({ queryKey: ["admin", "reviews"] })
  const toggle = useMutation({
    mutationFn: (r) => api(`/admin/reviews/${r._id}`, { method: "PATCH", body: { isApproved: !r.isApproved } }),
    onSuccess: (d) => { toast.success(d.item.isApproved ? "Review is visible" : "Review hidden"); refresh() },
  })
  const remove = useMutation({
    mutationFn: (id) => api(`/admin/reviews/${id}`, { method: "DELETE" }),
    onSuccess: () => { toast.success("Review deleted"); setDeleting(null); refresh() },
  })

  return (
    <>
      <PageHeader title="Reviews" subtitle="Moderate what customers see on product pages" actions={<Tabs value={status} onChange={(v) => { setStatus(v); setPage(1) }} options={[{ value: "all", label: "All" }, { value: "visible", label: "Visible" }, { value: "hidden", label: "Hidden" }]} />} />
      {isLoading ? <div className="space-y-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-28" />)}</div> : data.items.length === 0 ? (
        <EmptyState icon={Star} title="No reviews yet">Reviews appear here when customers rate products.</EmptyState>
      ) : (
        <div className="space-y-3">
          {data.items.map((r) => (
            <div key={r._id} className="card flex flex-wrap gap-4 p-5">
              {r.product && <Link to={`/product/${r.product.slug}`} target="_blank"><img src={imageUrl(r.product.image)} alt="" className="size-14 rounded-xl object-cover" /></Link>}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Stars value={r.rating} size="size-3.5" />
                  <span className="text-sm font-semibold">{r.name}</span>
                  {r.verifiedPurchase && <span className="flex items-center gap-0.5 text-xs text-emerald-700"><BadgeCheck className="size-3.5" />Verified</span>}
                  {!r.isApproved && <Badge tone="gray">Hidden</Badge>}
                  <span className="text-xs text-muted">· {relTime(r.createdAt)} · {r.user?.email}</span>
                </div>
                <p className="mt-0.5 text-xs text-muted">on <strong>{r.product?.name || "deleted product"}</strong></p>
                {r.comment && <p className="mt-2 text-sm">{r.comment}</p>}
              </div>
              <div className="flex items-start gap-1">
                <Button size="sm" variant="soft" onClick={() => toggle.mutate(r)}>{r.isApproved ? <><EyeOff className="size-4" />Hide</> : <><Eye className="size-4" />Show</>}</Button>
                <Button size="sm" variant="ghost" className="text-red-600" onClick={() => setDeleting(r)} aria-label="Delete review"><Trash2 className="size-4" /></Button>
              </div>
            </div>
          ))}
          <div className="pt-4"><Pagination page={page} pages={data.meta.pages} onChange={setPage} /></div>
        </div>
      )}
      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={() => remove.mutate(deleting._id)} loading={remove.isPending} title="Delete this review?" confirmLabel="Delete" danger>
        This permanently removes the review and updates the product rating.
      </ConfirmDialog>
    </>
  )
}
