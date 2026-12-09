import { useState } from "react"
import { Link } from "react-router-dom"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, ArcElement, BarElement, Filler, Tooltip, Legend } from "chart.js"
import { Line, Doughnut } from "react-chartjs-2"
import { Banknote, ShoppingCart, Receipt, UserPlus, AlertTriangle, ArrowRight, Clock } from "lucide-react"
import { api, imageUrl } from "../../lib/api"
import { useAuth } from "../../context/AuthContext"
import { useDocumentTitle } from "../../hooks/queries"
import { relTime, som, STATUS_META } from "../../lib/format"
import { PageHeader, StatCard, Tabs } from "../components/shared"
import { token, tokenAlpha } from "../../lib/tokens"
import { ErrorState, Skeleton, StatusBadge } from "../../components/ui"

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, ArcElement, BarElement, Filler, Tooltip, Legend)

const STATUS_COLORS = new Proxy({}, { get: (_, k) => token(`status-${String(k)}`) })
const compact = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : String(n))

export default function Dashboard() {
  useDocumentTitle("Dashboard")
  const { user } = useAuth()
  const [range, setRange] = useState("30")
  const { data, isLoading, isError, error, refetch } = useQuery({
    placeholderData: keepPreviousData, // keep the cards on screen so the figures count to the new range
    queryKey: ["admin", "dashboard", range],
    queryFn: () => api("/admin/dashboard", { params: { range } }),
    refetchInterval: 60_000,
  })

  const hour = new Date().getHours()
  const greet = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening"

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle={`${greet}, ${user.firstName}. Here’s how the bakery is doing.`}
        actions={<Tabs value={range} onChange={setRange} options={[{ value: "7", label: "7 days" }, { value: "30", label: "30 days" }, { value: "90", label: "90 days" }, { value: "365", label: "1 year" }]} />}
      />
      {isError ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-32" />)}<Skeleton className="h-80 sm:col-span-2 xl:col-span-3" /><Skeleton className="h-80" /></div>
      ) : (
        <div className="space-y-6">
          {data.counts.pendingOrders > 0 && (
            <Link to="/admin/orders?status=pending" className="flex items-center justify-between gap-3 rounded-full bg-orange px-5 py-3.5 font-display font-bold text-cocoa transition-transform hover:-rotate-[0.5deg]">
              <span className="flex items-center gap-3"><Clock className="size-5" /><span><strong>{data.counts.pendingOrders}</strong> order{data.counts.pendingOrders > 1 ? "s" : ""} waiting for confirmation</span></span>
              <ArrowRight className="size-4" />
            </Link>
          )}

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Revenue" icon={Banknote} value={som(data.kpis.revenue.value)} change={data.kpis.revenue.change} />
            <StatCard label="Orders" icon={ShoppingCart} value={data.kpis.orders.value} change={data.kpis.orders.change} />
            <StatCard label="Average order" icon={Receipt} value={som(data.kpis.aov.value)} change={data.kpis.aov.change} />
            <StatCard label="New customers" icon={UserPlus} value={data.kpis.customers.value} change={data.kpis.customers.change} />
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <div className="card p-5 xl:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-semibold">Revenue</h2>
                <span className="text-xs text-muted">Excludes cancelled orders</span>
              </div>
              <div className="h-72">
                <Line
                  data={{
                    labels: data.series.map((d) => new Date(d.date + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" })),
                    datasets: [
                      { label: "Revenue", data: data.series.map((d) => d.revenue), borderColor: token("crust"), backgroundColor: tokenAlpha("accent", 0.22), fill: true, tension: 0.35, pointRadius: data.series.length > 40 ? 0 : 2.5, borderWidth: 2, yAxisID: "y" },
                      { label: "Orders", data: data.series.map((d) => d.orders), borderColor: token("ink"), borderDash: [4, 4], tension: 0.35, pointRadius: 0, borderWidth: 1.5, yAxisID: "y1" },
                    ],
                  }}
                  options={{
                    maintainAspectRatio: false,
                    interaction: { mode: "index", intersect: false },
                    plugins: { legend: { position: "bottom", labels: { boxWidth: 10, usePointStyle: true } }, tooltip: { callbacks: { label: (c) => (c.datasetIndex === 0 ? ` ${som(c.raw)}` : ` ${c.raw} orders`) } } },
                    scales: {
                      x: { grid: { display: false }, ticks: { maxTicksLimit: 8, color: token("muted") } },
                      y: { beginAtZero: true, ticks: { callback: compact, color: token("muted") }, grid: { color: token("rule") } },
                      y1: { beginAtZero: true, position: "right", grid: { display: false }, ticks: { precision: 0, color: token("muted") } },
                    },
                  }}
                />
              </div>
            </div>

            <div className="card p-5">
              <h2 className="mb-4 font-semibold">Orders by status</h2>
              {data.byStatus.some((s) => s.count) ? (
                <div className="mx-auto h-60 max-w-60">
                  <Doughnut
                    data={{
                      labels: data.byStatus.filter((s) => s.count).map((s) => STATUS_META[s.status].label),
                      datasets: [{ data: data.byStatus.filter((s) => s.count).map((s) => s.count), backgroundColor: data.byStatus.filter((s) => s.count).map((s) => STATUS_COLORS[s.status]), borderWidth: 2, borderColor: token("white") }],
                    }}
                    options={{ maintainAspectRatio: false, cutout: "68%", plugins: { legend: { position: "bottom", labels: { boxWidth: 8, usePointStyle: true, font: { size: 11 } } } } }}
                  />
                </div>
              ) : (
                <p className="py-16 text-center text-sm text-muted">No orders in this period</p>
              )}
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="card p-5">
              <h2 className="mb-4 font-semibold">Best sellers</h2>
              {data.topProducts.length === 0 ? <p className="py-8 text-center text-sm text-muted">No sales yet</p> : (
                <ul className="space-y-3">
                  {data.topProducts.map((p, i) => (
                    <li key={p._id || i} className="flex items-center gap-3">
                      <span className="w-4 text-sm font-bold text-muted">{i + 1}</span>
                      <img src={imageUrl(p.image)} alt="" className="size-10 rounded-lg object-cover" />
                      <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{p.name}</p><p className="text-xs text-muted">{p.quantity} sold</p></div>
                      <span className="text-sm font-semibold">{compact(p.revenue)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="card p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-semibold"><AlertTriangle className="size-4 text-amber-500" />Low stock</h2>
                <Link to="/admin/products?stock=low" className="link text-xs">View all</Link>
              </div>
              {data.lowStock.length === 0 ? <p className="py-8 text-center text-sm text-muted">Everything’s well stocked</p> : (
                <ul className="space-y-3">
                  {data.lowStock.map((p) => (
                    <li key={p._id}>
                      <Link to={`/admin/products/${p._id}`} className="flex items-center gap-3 rounded-lg hover:bg-cream/50">
                        <img src={imageUrl(p.image)} alt="" className="size-10 rounded-lg object-cover" />
                        <span className="flex-1 truncate text-sm font-medium">{p.name}</span>
                        <span className={p.stock === 0 ? "text-sm font-bold text-red-600" : "text-sm font-bold text-amber-600"}>{p.stock === 0 ? "Out" : `${p.stock} left`}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="card p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-semibold">Recent orders</h2>
                <Link to="/admin/orders" className="link text-xs">View all</Link>
              </div>
              {data.recentOrders.length === 0 ? <p className="py-8 text-center text-sm text-muted">No orders yet</p> : (
                <ul className="space-y-1">
                  {data.recentOrders.map((o) => (
                    <li key={o._id}>
                      <Link to={`/admin/orders/${o._id}`} className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-cream/50">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{o.deliveryAddress?.firstName} {o.deliveryAddress?.lastName}</p>
                          <p className="text-xs text-muted">{o.orderNumber} · {relTime(o.createdAt)}</p>
                        </div>
                        <div className="text-right"><p className="text-sm font-semibold">{compact(o.totalPrice)}</p><StatusBadge status={o.status} /></div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
