import { useState } from "react"
import { Link } from "react-router-dom"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { Package, ChevronRight } from "lucide-react"
import { api, imageUrl } from "../../lib/api"
import { useDocumentTitle } from "../../hooks/queries"
import { cn, date, slotDate, som } from "../../lib/format"
import { Button, EmptyState, ErrorState, Pagination, Skeleton, StatusBadge } from "../../components/ui"

const FILTERS = [
  { value: "all", label: "All" },
  { value: "active", label: "In progress" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
]

export default function Orders() {
  useDocumentTitle("My orders")
  const [status, setStatus] = useState("all")
  const [page, setPage] = useState(1)
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["orders", "mine", status, page],
    queryFn: () => api("/orders/mine", { params: { status, page } }),
    placeholderData: keepPreviousData,
  })

  return (
    <div>
      <div className="scrollbar-none mb-6 flex gap-2 overflow-x-auto">
        {FILTERS.map((f) => (
          <button key={f.value} onClick={() => { setStatus(f.value); setPage(1) }} className={cn("shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium", status === f.value ? "border-cocoa bg-cocoa text-white" : "border-line bg-white hover:bg-cream")}>{f.label}</button>
        ))}
      </div>
      {isError ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : isLoading ? (
        <div className="space-y-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-28" />)}</div>
      ) : data.items.length === 0 ? (
        <EmptyState icon={Package} title="No orders yet" action={<Button to="/shop">Start shopping</Button>}>When you place an order it will show up here.</EmptyState>
      ) : (
        <>
          <ul className="space-y-3">
            {data.items.map((o) => (
              <li key={o._id}>
                <Link to={`/account/orders/${o._id}`} className="card flex items-center gap-4 p-4 transition hover:shadow-md sm:p-5">
                  <div className="hidden -space-x-3 sm:flex">
                    {o.items.slice(0, 3).map((i, idx) => <img key={idx} src={imageUrl(i.image)} alt="" className="size-12 rounded-full border-2 border-white object-cover" />)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-semibold">{o.orderNumber || o._id.slice(-8).toUpperCase()}</span>
                      <StatusBadge status={o.status} />
                    </div>
                    <p className="mt-1 truncate text-sm text-muted">{o.items.map((i) => `${i.name} × ${i.quantity}`).join(", ")}</p>
                    <p className="mt-0.5 text-xs text-muted">Placed {date(o.createdAt)} · {o.deliveryMethod === "pickup" ? "Pickup" : "Delivery"} {slotDate(o.deliverySlot?.date)}</p>
                  </div>
                  <span className="shrink-0 font-semibold">{som(o.totalPrice)}</span>
                  <ChevronRight className="size-4 shrink-0 text-muted" />
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-6"><Pagination page={page} pages={data.meta.pages} onChange={setPage} /></div>
        </>
      )}
    </div>
  )
}
