import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Download, Plus, X } from "lucide-react"
import { api, download } from "../../lib/api"
import { useAuth } from "../../context/AuthContext"
import { useToast } from "../../context/ToastContext"
import { useDocumentTitle } from "../../hooks/queries"
import { slotLabel } from "../../lib/format"
import { PageHeader } from "../components/shared"
import { Button, Input, PageLoader, Toggle } from "../../components/ui"

function Section({ title, description, children }) {
  return (
    <section className="card grid gap-6 p-6 lg:grid-cols-[260px_1fr]">
      <div><h2 className="font-semibold">{title}</h2>{description && <p className="mt-1 text-sm text-muted">{description}</p>}</div>
      <div className="space-y-4">{children}</div>
    </section>
  )
}

export default function Settings() {
  useDocumentTitle("Settings")
  const { data, isLoading } = useQuery({ queryKey: ["admin", "settings"], queryFn: () => api("/admin/settings") })
  if (isLoading || !data) return <PageLoader />
  return <SettingsForm key={data.settings.updatedAt} initial={data.settings} />
}

function SettingsForm({ initial }) {
  const { isAdmin } = useAuth()
  const toast = useToast()
  const qc = useQueryClient()
  const subs = useQuery({ queryKey: ["admin", "subscribers"], queryFn: () => api("/admin/subscribers") })
  const [form, setForm] = useState(initial)
  const [newSlot, setNewSlot] = useState("")

  const save = useMutation({
    mutationFn: () => {
      const n = (v) => Number(v) || 0
      const { storeName, phone, email, address, openingHours, deliverySlots, pickupEnabled, acceptingOrders, announcement } = form
      return api("/admin/settings", {
        method: "PUT",
        body: {
          storeName, phone, email, address, openingHours, deliverySlots, pickupEnabled, acceptingOrders,
          announcement: { enabled: announcement.enabled, text: announcement.text || "" },
          deliveryFee: n(form.deliveryFee), freeDeliveryThreshold: n(form.freeDeliveryThreshold), minOrderAmount: n(form.minOrderAmount),
          sameDayCutoffHour: n(form.sameDayCutoffHour), maxDaysAhead: n(form.maxDaysAhead) || 1,
        },
      })
    },
    onSuccess: () => { toast.success("Settings saved"); qc.invalidateQueries({ queryKey: ["admin", "settings"] }); qc.invalidateQueries({ queryKey: ["settings"] }) },
    onError: (e) => toast.error(e.message),
  })

  const set = (k) => (e) => setForm({ ...form, [k]: e?.target ? e.target.value : e })
  const addSlot = () => {
    const s = newSlot.toUpperCase().replace(/\s/g, "")
    if (!/^\d{1,2}(AM|PM)-\d{1,2}(AM|PM)$/.test(s)) return toast.error("Use the format 9AM-12PM")
    if (!form.deliverySlots.includes(s)) setForm({ ...form, deliverySlots: [...form.deliverySlots, s] })
    setNewSlot("")
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); save.mutate() }} className="space-y-6">
      <PageHeader title="Settings" subtitle={isAdmin ? "Store-wide configuration" : "Only admins can change settings"} actions={isAdmin && <Button type="submit" loading={save.isPending}>Save settings</Button>} />
      <fieldset disabled={!isAdmin} className="space-y-6">
        <Section title="Ordering" description="Pause online orders during holidays or when you're fully booked.">
          <Toggle checked={form.acceptingOrders} onChange={set("acceptingOrders")} label="Accepting online orders" description="When off, customers can browse but not check out" />
          <Toggle checked={form.pickupEnabled} onChange={set("pickupEnabled")} label="Allow store pickup" />
          <div className="grid gap-4 sm:grid-cols-3">
            <Input label="Minimum order (so'm)" type="number" min="0" value={form.minOrderAmount} onChange={set("minOrderAmount")} hint="0 = no minimum" />
            <Input label="Same-day cutoff (hour)" type="number" min="0" max="23" value={form.sameDayCutoffHour} onChange={set("sameDayCutoffHour")} hint="24h, Tashkent time" />
            <Input label="Book up to (days ahead)" type="number" min="1" max="60" value={form.maxDaysAhead} onChange={set("maxDaysAhead")} />
          </div>
        </Section>

        <Section title="Delivery" description="Fees and the time windows customers can choose from.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Delivery fee (so'm)" type="number" min="0" value={form.deliveryFee} onChange={set("deliveryFee")} />
            <Input label="Free delivery over (so'm)" type="number" min="0" value={form.freeDeliveryThreshold} onChange={set("freeDeliveryThreshold")} />
          </div>
          <div>
            <p className="label">Delivery time slots</p>
            <div className="flex flex-wrap gap-2">
              {form.deliverySlots.map((s) => (
                <span key={s} className="inline-flex items-center gap-1.5 rounded-lg bg-cream px-3 py-1.5 text-sm font-medium">
                  {slotLabel(s)}
                  {form.deliverySlots.length > 1 && <button type="button" onClick={() => setForm({ ...form, deliverySlots: form.deliverySlots.filter((x) => x !== s) })} aria-label={`Remove ${s}`}><X className="size-3.5" /></button>}
                </span>
              ))}
            </div>
            <div className="mt-2 flex max-w-xs gap-2">
              <input value={newSlot} onChange={(e) => setNewSlot(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addSlot())} placeholder="e.g. 7AM-9AM" className="input h-10" />
              <Button type="button" variant="soft" size="sm" onClick={addSlot}><Plus className="size-4" />Add</Button>
            </div>
          </div>
        </Section>

        <Section title="Announcement bar" description="A short message at the top of every page.">
          <Toggle checked={form.announcement?.enabled} onChange={(v) => setForm({ ...form, announcement: { ...form.announcement, enabled: v } })} label="Show announcement" />
          <Input label="Text" maxLength={160} value={form.announcement?.text || ""} onChange={(e) => setForm({ ...form, announcement: { ...form.announcement, text: e.target.value } })} />
        </Section>

        <Section title="Store details" description="Shown in the footer, contact page and emails.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Store name" value={form.storeName} onChange={set("storeName")} />
            <Input label="Phone" value={form.phone} onChange={set("phone")} />
            <Input label="Email" type="email" value={form.email} onChange={set("email")} />
            <Input label="Opening hours" value={form.openingHours} onChange={set("openingHours")} />
            <Input className="sm:col-span-2" label="Address" value={form.address} onChange={set("address")} />
          </div>
        </Section>
      </fieldset>

      <Section title="Newsletter" description="People who subscribed in the footer or homepage.">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm"><strong className="font-display text-2xl">{subs.data?.total ?? "–"}</strong> active subscribers</p>
          <Button type="button" variant="soft" size="sm" onClick={() => download("/admin/subscribers", { format: "csv" }, "subscribers.csv").catch((e) => toast.error(e.message))}><Download className="size-4" />Export CSV</Button>
        </div>
      </Section>
    </form>
  )
}
