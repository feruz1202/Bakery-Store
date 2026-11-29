import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { Users } from "lucide-react"
import { api } from "../../lib/api"
import { useDebounced, useDocumentTitle } from "../../hooks/queries"
import { date, relTime, som } from "../../lib/format"
import { PageHeader, SearchInput, Table, TableSkeleton, Tabs, Td, Th } from "../components/shared"
import { Badge, EmptyState, ErrorState, Pagination } from "../../components/ui"

export default function Customers() {
  useDocumentTitle("Customers")
  const navigate = useNavigate()
  const [q, setQ] = useState("")
  const [role, setRole] = useState("customer")
  const [page, setPage] = useState(1)
  const dq = useDebounced(q)
  const params = { q: dq, role, page, limit: 25 }
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["admin", "customers", params],
    queryFn: () => api("/admin/customers", { params }),
    placeholderData: keepPreviousData,
  })

  return (
    <>
      <PageHeader title="Customers" subtitle={data ? `${data.meta.total} accounts` : " "} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1) }} placeholder="Name, email or phone" className="min-w-60 flex-1" />
        <Tabs value={role} onChange={(v) => { setRole(v); setPage(1) }} options={[{ value: "customer", label: "Customers" }, { value: "staff", label: "Staff" }, { value: "admin", label: "Admins" }, { value: "all", label: "All" }]} />
      </div>
      {isError ? <ErrorState error={error} onRetry={refetch} /> : (
        <>
          <Table>
            <thead><tr><Th>Name</Th><Th>Contact</Th><Th>Orders</Th><Th>Total spent</Th><Th>Last order</Th><Th>Joined</Th></tr></thead>
            {isLoading ? <TableSkeleton cols={6} /> : (
              <tbody>
                {data.items.map((u) => (
                  <tr key={u._id} onClick={() => navigate(`/admin/customers/${u._id}`)} className="cursor-pointer hover:bg-cream/30">
                    <Td>
                      <div className="flex items-center gap-3">
                        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-honey/25 text-sm font-bold">{u.firstName?.[0]}{u.lastName?.[0]}</span>
                        <div>
                          <p className="font-medium">{u.firstName} {u.lastName}</p>
                          <div className="flex gap-1">{u.role !== "customer" && <Badge tone="gold" className="capitalize">{u.role}</Badge>}{u.isActive === false && <Badge tone="red">Disabled</Badge>}</div>
                        </div>
                      </div>
                    </Td>
                    <Td><p>{u.email}</p><p className="text-xs text-muted">{u.phone || "—"}</p></Td>
                    <Td className="tabular-nums">{u.orderCount}</Td>
                    <Td className="whitespace-nowrap font-semibold">{som(u.totalSpent)}</Td>
                    <Td className="text-muted">{u.lastOrderAt ? relTime(u.lastOrderAt) : "—"}</Td>
                    <Td className="whitespace-nowrap text-muted">{date(u.createdAt)}</Td>
                  </tr>
                ))}
              </tbody>
            )}
          </Table>
          {data?.items.length === 0 && <EmptyState icon={Users} title="No accounts found" />}
          <div className="mt-6"><Pagination page={page} pages={data?.meta.pages} onChange={setPage} /></div>
        </>
      )}
    </>
  )
}
