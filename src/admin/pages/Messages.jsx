import { useState } from "react"
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Mail, Archive, Reply, Trash2, Inbox } from "lucide-react"
import { api } from "../../lib/api"
import { useAuth } from "../../context/AuthContext"
import { useToast } from "../../context/ToastContext"
import { useDocumentTitle } from "../../hooks/queries"
import { cn, dateTime, relTime } from "../../lib/format"
import { PageHeader, Tabs } from "../components/shared"
import { Badge, Button, EmptyState, Pagination, Skeleton } from "../../components/ui"

export default function Messages() {
  useDocumentTitle("Messages")
  const { isAdmin } = useAuth()
  const toast = useToast()
  const qc = useQueryClient()
  const [status, setStatus] = useState("inbox")
  const [page, setPage] = useState(1)
  const [openId, setOpenId] = useState(null)
  const { data, isLoading } = useQuery({
    queryKey: ["admin", "messages", status, page],
    queryFn: () => api("/admin/messages", { params: { status: status === "inbox" ? undefined : status, page } }),
    placeholderData: keepPreviousData,
  })
  const refresh = () => qc.invalidateQueries({ queryKey: ["admin"] })
  const setMsgStatus = useMutation({
    mutationFn: ({ id, status }) => api(`/admin/messages/${id}`, { method: "PATCH", body: { status } }),
    onSuccess: refresh,
  })
  const remove = useMutation({
    mutationFn: (id) => api(`/admin/messages/${id}`, { method: "DELETE" }),
    onSuccess: () => { toast.success("Message deleted"); refresh() },
  })

  const openMsg = (m) => {
    setOpenId(openId === m._id ? null : m._id)
    if (m.status === "new") setMsgStatus.mutate({ id: m._id, status: "read" })
  }

  return (
    <>
      <PageHeader title="Messages" subtitle="From the contact form" actions={<Tabs value={status} onChange={(v) => { setStatus(v); setPage(1) }} options={[{ value: "inbox", label: "Inbox" }, { value: "new", label: "Unread" }, { value: "archived", label: "Archived" }]} />} />
      {isLoading ? <div className="space-y-2">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-20" />)}</div> : data.items.length === 0 ? (
        <EmptyState icon={Inbox} title="No messages">You're all caught up.</EmptyState>
      ) : (
        <div className="card divide-y divide-line overflow-hidden">
          {data.items.map((m) => (
            <div key={m._id} className={cn(m.status === "new" && "bg-honey/5")}>
              <button onClick={() => openMsg(m)} className="flex w-full items-start gap-4 px-5 py-4 text-left hover:bg-cream/30">
                <span className={cn("mt-2 size-2 shrink-0 rounded-full", m.status === "new" ? "bg-gold" : "bg-transparent")} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className={cn("truncate", m.status === "new" && "font-semibold")}>{m.name}</p>
                    <span className="truncate text-xs text-muted">{m.email}</span>
                    {m.status === "archived" && <Badge tone="gray">Archived</Badge>}
                  </div>
                  <p className="truncate text-sm"><span className="font-medium">{m.subject || "(no subject)"}</span> <span className="text-muted">— {m.message}</span></p>
                </div>
                <span className="shrink-0 text-xs text-muted">{relTime(m.createdAt)}</span>
              </button>
              {openId === m._id && (
                <div className="border-t border-line bg-white px-5 py-5 pl-11 animate-fade-in">
                  <p className="text-xs text-muted">{dateTime(m.createdAt)}{m.phone && ` · ${m.phone}`}</p>
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{m.message}</p>
                  <div className="mt-5 flex flex-wrap gap-2">
                    <Button size="sm" href={`mailto:${m.email}?subject=${encodeURIComponent("Re: " + (m.subject || "Your message to Farine & Co."))}`}><Reply className="size-4" />Reply by email</Button>
                    {m.status !== "archived" ? (
                      <Button size="sm" variant="soft" onClick={() => setMsgStatus.mutate({ id: m._id, status: "archived" })}><Archive className="size-4" />Archive</Button>
                    ) : (
                      <Button size="sm" variant="soft" onClick={() => setMsgStatus.mutate({ id: m._id, status: "read" })}><Mail className="size-4" />Move to inbox</Button>
                    )}
                    {m.status !== "new" && <Button size="sm" variant="ghost" onClick={() => setMsgStatus.mutate({ id: m._id, status: "new" })}>Mark unread</Button>}
                    {isAdmin && <Button size="sm" variant="ghost" className="text-red-600" onClick={() => remove.mutate(m._id)}><Trash2 className="size-4" />Delete</Button>}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      <div className="mt-6"><Pagination page={page} pages={data?.meta.pages} onChange={setPage} /></div>
    </>
  )
}
