import { useState } from "react"
import { useMutation } from "@tanstack/react-query"
import { Mail, MapPin, Phone, Clock, CheckCircle2 } from "lucide-react"
import { api } from "../lib/api"
import { useAuth } from "../context/AuthContext"
import { useDocumentTitle, useSettings } from "../hooks/queries"
import { Button, Input, Textarea } from "../components/ui"

export default function Contact() {
  useDocumentTitle("Contact us")
  const { user } = useAuth()
  const { data: s } = useSettings()
  const [form, setForm] = useState({ name: user ? `${user.firstName} ${user.lastName}` : "", email: user?.email || "", phone: "", subject: "", message: "" })
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const m = useMutation({ mutationFn: () => api("/contact", { method: "POST", body: form }) })
  const errs = Object.fromEntries((m.error?.details || []).map((d) => [d.field, d.message]))

  const info = [
    { icon: MapPin, label: "Visit", value: s?.address },
    { icon: Phone, label: "Call", value: s?.phone, href: s?.phone && `tel:${s.phone.replace(/\s/g, "")}` },
    { icon: Mail, label: "Email", value: s?.email, href: s?.email && `mailto:${s.email}` },
    { icon: Clock, label: "Hours", value: s?.openingHours },
  ]

  return (
    <div className="container-page py-14">
      <div className="max-w-2xl">
        <p className="eyebrow">Get in touch</p>
        <h1 className="h-display mt-2 text-4xl">We'd love to hear from you</h1>
        <p className="mt-3 text-muted">Custom cakes, catering, wholesale or just a question about your order — send us a message and we'll reply within one business day.</p>
      </div>
      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_360px]">
        <div className="card p-6 sm:p-8">
          {m.isSuccess ? (
            <div className="py-10 text-center">
              <CheckCircle2 className="mx-auto size-12 text-emerald-600" />
              <p className="h-display mt-4 text-2xl">Message sent</p>
              <p className="mt-2 text-muted">{m.data.message}</p>
            </div>
          ) : (
            <form onSubmit={(e) => { e.preventDefault(); m.mutate() }} className="grid gap-4 sm:grid-cols-2">
              <Input label="Name" required value={form.name} onChange={set("name")} error={errs.name} />
              <Input label="Email" type="email" required value={form.email} onChange={set("email")} error={errs.email} />
              <Input label="Phone (optional)" type="tel" value={form.phone} onChange={set("phone")} />
              <Input label="Subject" placeholder="Custom cake, catering…" value={form.subject} onChange={set("subject")} />
              <Textarea className="sm:col-span-2" label="Message" required rows={6} value={form.message} onChange={set("message")} error={errs.message} maxLength={3000} />
              {m.isError && !Object.keys(errs).length && <p className="text-sm text-red-600 sm:col-span-2">{m.error.message}</p>}
              <div className="sm:col-span-2"><Button type="submit" size="lg" loading={m.isPending}>Send message</Button></div>
            </form>
          )}
        </div>
        <aside className="space-y-4">
          {info.map(({ icon: Icon, label, value, href }) => (
            <div key={label} className="flex gap-4 rounded-2xl bg-cream/60 p-5">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white"><Icon className="size-5 text-gold" /></span>
              <div><p className="text-xs font-semibold uppercase tracking-wider text-muted">{label}</p>{href ? <a href={href} className="font-medium hover:text-gold">{value}</a> : <p className="font-medium">{value || "—"}</p>}</div>
            </div>
          ))}
        </aside>
      </div>
    </div>
  )
}
