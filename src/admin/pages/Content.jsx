import { useRef, useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ArrowDown, ArrowUp, ExternalLink, GripVertical, Plus, RotateCcw, Trash2 } from "lucide-react"
import { useFlip } from "../../lib/motion"
import { api } from "../../lib/api"
import { useAuth } from "../../context/AuthContext"
import { useToast } from "../../context/ToastContext"
import { useDocumentTitle } from "../../hooks/queries"
import { CONTENT_ICONS } from "../../lib/contentIcons"
import { cn } from "../../lib/format"
import { ImageUploader, PageHeader, Tabs } from "../components/shared"
import { Button, ConfirmDialog, Input, PageLoader, Select, Textarea, Toggle } from "../../components/ui"

export default function Content() {
  useDocumentTitle("Website")
  const { data, isLoading } = useQuery({ queryKey: ["admin", "content"], queryFn: () => api("/admin/content") })
  if (isLoading || !data) return <PageLoader />
  return <ContentEditor key={JSON.stringify(data.content).length} initial={data.content} defaults={data.defaults} />
}

function Card({ title, description, children, preview }) {
  return (
    <section className="card p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-2">
        <div><h2 className="font-semibold">{title}</h2>{description && <p className="mt-0.5 text-sm text-muted">{description}</p>}</div>
        {preview && <a href={preview} target="_blank" rel="noreferrer" className="link inline-flex items-center gap-1 text-xs">View on site <ExternalLink className="size-3" /></a>}
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  )
}

/** Generic editor for a list of items (add / remove / reorder by dragging or with the arrows) */
function ListEditor({ items, onChange, blank, max = 20, addLabel = "Add", render }) {
  // stable keys that travel with each item, so reordering animates instead of swapping contents
  const [keyList, setKeys] = useState(() => items.map((_, i) => i))
  let keys = keyList
  if (keys.length !== items.length) {
    // items added or the list was reset: grow or trim the keys to match
    const top = Math.max(-1, ...keys)
    keys = items.length > keys.length ? [...keys, ...Array.from({ length: items.length - keys.length }, (_, j) => top + 1 + j)] : keys.slice(0, items.length)
    setKeys(keys)
  }
  const list = useRef(null)
  useFlip(list)
  const [dragging, setDragging] = useState(null)
  const [over, setOver] = useState(null)

  const reorder = (from, to) => {
    if (from === to) return
    const next = [...items], k = [...keys]
    next.splice(to, 0, ...next.splice(from, 1))
    k.splice(to, 0, ...k.splice(from, 1))
    setKeys(k)
    onChange(next)
  }
  const removeAt = (i) => {
    setKeys(keys.filter((_, j) => j !== i))
    onChange(items.filter((_, j) => j !== i))
  }
  return (
    <div className="space-y-3">
      <div ref={list} className="space-y-3">
        {items.map((item, i) => (
          <div
            key={keys[i]}
            data-flip={keys[i]}
            onDragOver={(e) => { if (dragging == null) return; e.preventDefault(); setOver(i) }}
            onDrop={(e) => { e.preventDefault(); if (dragging != null) reorder(dragging, i); setDragging(null); setOver(null) }}
            className={cn("rounded-[14px] border-2 bg-cream/40 p-4 transition-[border-color,opacity,scale]", dragging === i ? "scale-[0.98] opacity-50" : "", over === i && dragging !== i ? "border-cocoa border-dashed" : "border-transparent")}
          >
            <div className="mb-3 flex items-center justify-between">
              <span
                draggable
                onDragStart={(e) => { setDragging(i); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setDragImage(e.currentTarget.closest("[data-flip]"), 24, 24) }}
                onDragEnd={() => { setDragging(null); setOver(null) }}
                className="flex cursor-grab items-center gap-1.5 text-sm font-medium text-muted active:cursor-grabbing"
                title="Drag to reorder"
              >
                <GripVertical className="size-4" aria-hidden="true" />#{i + 1}
              </span>
              <div className="flex gap-0.5">
                <button type="button" disabled={i === 0} onClick={() => reorder(i, i - 1)} className="grid size-7 place-items-center rounded-md hover:bg-cream disabled:opacity-30" aria-label="Move up"><ArrowUp className="size-3.5" /></button>
                <button type="button" disabled={i === items.length - 1} onClick={() => reorder(i, i + 1)} className="grid size-7 place-items-center rounded-md hover:bg-cream disabled:opacity-30" aria-label="Move down"><ArrowDown className="size-3.5" /></button>
                <button type="button" onClick={() => removeAt(i)} className="grid size-7 place-items-center rounded-md text-muted hover:bg-red-50 hover:text-red-600" aria-label="Remove"><Trash2 className="size-3.5" /></button>
              </div>
            </div>
            {render(item, (patch) => onChange(items.map((x, j) => (j === i ? { ...x, ...patch } : x))))}
          </div>
        ))}
      </div>
      {items.length < max && <Button type="button" variant="soft" size="sm" onClick={() => onChange([...items, { ...blank }])}><Plus className="size-4" />{addLabel}</Button>}
    </div>
  )
}

const ResetBtn = ({ onClick }) => (
  <button type="button" onClick={onClick} className="inline-flex items-center gap-1 text-xs text-muted hover:text-cocoa"><RotateCcw className="size-3" />Restore original</button>
)

const IconSelect = ({ value, onChange }) => (
  <Select label="Icon" value={value} onChange={(e) => onChange(e.target.value)}>
    {Object.entries(CONTENT_ICONS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
  </Select>
)

const PLACEHOLDER_HINT = "You can use {deliveryFee}, {freeDeliveryThreshold}, {cutoff}, {maxDaysAhead} and {phone}. They’re filled in from Settings automatically."

function ContentEditor({ initial, defaults }) {
  const { isAdmin } = useAuth()
  const toast = useToast()
  const qc = useQueryClient()
  const [c, setC] = useState(initial)
  const [tab, setTab] = useState("home")
  const [resetting, setResetting] = useState(null)
  const dirty = JSON.stringify(c) !== JSON.stringify(initial)

  const set = (section, patch) => setC((prev) => ({ ...prev, [section]: Array.isArray(patch) ? patch : { ...prev[section], ...patch } }))
  const field = (section, key, props = {}) => {
    const Comp = props.rows ? Textarea : Input
    return <Comp {...props} value={c[section][key] ?? ""} onChange={(e) => set(section, { [key]: e.target.value })} />
  }

  const save = useMutation({
    mutationFn: () => api("/admin/content", { method: "PUT", body: c }),
    onSuccess: () => {
      toast.success("Website updated. Changes are live")
      qc.invalidateQueries({ queryKey: ["admin", "content"] })
      qc.invalidateQueries({ queryKey: ["settings"] })
    },
    onError: (e) => toast.error(e.message),
  })

  const resetSection = (key) => {
    setC((prev) => ({ ...prev, [key]: structuredClone(defaults[key]) }))
    setResetting(null)
    toast.success("Restored the original text. Press Publish to make it live")
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); save.mutate() }} className="space-y-6">
      <PageHeader
        title="Website"
        subtitle={isAdmin ? "Edit the text and pictures customers see. Press Publish and the site updates immediately." : "Only admins can edit the website"}
        actions={isAdmin && <><Button type="button" variant="ghost" disabled={!dirty} onClick={() => setC(initial)}>Discard</Button><Button type="submit" loading={save.isPending} disabled={!dirty}>Publish changes</Button></>}
      />
      {dirty && <p className="rounded-xl bg-amber-50 px-4 py-2 text-sm text-amber-900">You have unpublished changes.</p>}
      <Tabs value={tab} onChange={setTab} options={[{ value: "home", label: "Homepage" }, { value: "about", label: "About page" }, { value: "faq", label: "FAQ" }, { value: "footer", label: "Footer & social" }]} />

      <fieldset disabled={!isAdmin} className="space-y-6">
        {tab === "home" && (
          <>
            <Card title="Hero banner" description="The big section at the top of the homepage." preview="/">
              <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
                <div className="space-y-4">
                  {field("hero", "badge", { label: "Small label above the title", maxLength: 40 })}
                  <div className="grid gap-4 sm:grid-cols-3">
                    {field("hero", "title", { label: "Title", maxLength: 80 })}
                    {field("hero", "highlight", { label: "Highlighted words (gold)", maxLength: 80 })}
                    {field("hero", "titleEnd", { label: "Title ending", maxLength: 80 })}
                  </div>
                  {field("hero", "subtitle", { label: "Text under the title", rows: 3, maxLength: 400 })}
                  <div className="grid gap-4 sm:grid-cols-2">
                    {field("hero", "primaryCta", { label: "Main button", maxLength: 30, hint: "Goes to the shop" })}
                    {field("hero", "secondaryCta", { label: "Second button", maxLength: 30, hint: "Goes to the About page" })}
                  </div>
                </div>
                <ImageUploader label="Hero photo" value={c.hero.image} onChange={(image) => set("hero", { image })} />
              </div>
              <div>
                <p className="label">Highlights under the buttons (up to 4)</p>
                <ListEditor items={c.hero.stats} max={4} blank={{ label: "", value: "" }} addLabel="Add highlight" onChange={(stats) => set("hero", { stats })} render={(s, up) => (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input label="Number / value" value={s.value} maxLength={20} onChange={(e) => up({ value: e.target.value })} placeholder="1987" />
                    <Input label="Label" value={s.label} maxLength={30} onChange={(e) => up({ label: e.target.value })} placeholder="Since" />
                  </div>
                )} />
              </div>
              <ResetBtn onClick={() => setResetting("hero")} />
            </Card>

            <Card title="Homepage sections" description="Headings for the category and featured-product sections. Featured products are chosen with the ★ on the Products page." preview="/">
              <div className="grid gap-4 sm:grid-cols-2">
                {field("home", "categoriesTitle", { label: "Categories heading" })}
                {field("home", "featuredEyebrow", { label: "Featured: small label (not shown in the new design)" })}
                {field("home", "featuredTitle", { label: "Featured: heading" })}
                {field("home", "featuredSubtitle", { label: "Featured: subtitle" })}
              </div>
            </Card>

            <Card title="Why choose us" description="The row of cards in the middle of the homepage." preview="/">
              <div className="grid gap-4 sm:grid-cols-2">
                {field("home", "promiseTitle", { label: "Heading" })}
                {field("home", "promiseSubtitle", { label: "Subtitle" })}
              </div>
              <ListEditor items={c.home.promises} max={8} blank={{ icon: "star", title: "", text: "" }} addLabel="Add card" onChange={(promises) => set("home", { promises })} render={(p, up) => (
                <div className="grid gap-3 sm:grid-cols-[180px_1fr]">
                  <IconSelect value={p.icon} onChange={(icon) => up({ icon })} />
                  <Input label="Title" value={p.title} maxLength={60} onChange={(e) => up({ title: e.target.value })} />
                  <Textarea className="sm:col-span-2" label="Text" rows={2} maxLength={240} value={p.text} onChange={(e) => up({ text: e.target.value })} hint={PLACEHOLDER_HINT} />
                </div>
              )} />
            </Card>

            <Card title="Customer reviews" description="Quotes shown on the dark band." preview="/">
              <Toggle checked={c.home.showTestimonials} onChange={(v) => set("home", { showTestimonials: v })} label="Show this section" />
              {field("home", "testimonialsTitle", { label: "Heading" })}
              <ListEditor items={c.home.testimonials} max={12} blank={{ name: "", where: "", text: "" }} addLabel="Add review" onChange={(testimonials) => set("home", { testimonials })} render={(t, up) => (
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input label="Name" value={t.name} maxLength={60} onChange={(e) => up({ name: e.target.value })} />
                  <Input label="Area / district" value={t.where} maxLength={60} onChange={(e) => up({ where: e.target.value })} />
                  <Textarea className="sm:col-span-2" label="Quote" rows={2} maxLength={400} value={t.text} onChange={(e) => up({ text: e.target.value })} />
                </div>
              )} />
            </Card>

            <Card title="Newsletter box" preview="/">
              <div className="grid gap-4 sm:grid-cols-2">
                {field("home", "newsletterTitle", { label: "Heading" })}
                {field("home", "newsletterText", { label: "Text" })}
              </div>
              <ResetBtn onClick={() => setResetting("home")} />
            </Card>
          </>
        )}

        {tab === "about" && (
          <>
            <Card title="Our story" preview="/about">
              <div className="grid gap-4 sm:grid-cols-2">
                {field("about", "title", { label: "Page title" })}
                {field("about", "subtitle", { label: "Subtitle" })}
              </div>
              <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
                <div className="space-y-4">
                  {field("about", "storyTitle", { label: "Story heading" })}
                  {field("about", "story", { label: "Story", rows: 8, maxLength: 4000, hint: "Leave an empty line between paragraphs." })}
                  {field("about", "quote", { label: "Highlighted quote", rows: 2 })}
                </div>
                <ImageUploader label="Story photo" value={c.about.image} onChange={(image) => set("about", { image })} />
              </div>
            </Card>
            <Card title="What we stand for" preview="/about">
              {field("about", "valuesTitle", { label: "Heading" })}
              <ListEditor items={c.about.values} max={8} blank={{ icon: "star", title: "", text: "" }} addLabel="Add value" onChange={(values) => set("about", { values })} render={(v, up) => (
                <div className="grid gap-3 sm:grid-cols-[180px_1fr]">
                  <IconSelect value={v.icon} onChange={(icon) => up({ icon })} />
                  <Input label="Title" value={v.title} maxLength={60} onChange={(e) => up({ title: e.target.value })} />
                  <Textarea className="sm:col-span-2" label="Text" rows={2} maxLength={240} value={v.text} onChange={(e) => up({ text: e.target.value })} />
                </div>
              )} />
            </Card>
            <Card title="Team" description="People shown at the bottom of the About page." preview="/about">
              {field("about", "teamTitle", { label: "Heading" })}
              <ListEditor items={c.about.team} max={12} blank={{ name: "", role: "", note: "", image: "" }} addLabel="Add person" onChange={(team) => set("about", { team })} render={(t, up) => (
                <div className="grid gap-4 sm:grid-cols-[120px_1fr]">
                  <ImageUploader compact label="" value={t.image} onChange={(image) => up({ image })} />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input label="Name" value={t.name} maxLength={60} onChange={(e) => up({ name: e.target.value })} />
                    <Input label="Role" value={t.role} maxLength={60} onChange={(e) => up({ role: e.target.value })} />
                    <Input className="sm:col-span-2" label="Short note" value={t.note} maxLength={120} onChange={(e) => up({ note: e.target.value })} />
                  </div>
                </div>
              )} />
              <ResetBtn onClick={() => setResetting("about")} />
            </Card>
          </>
        )}

        {tab === "faq" && (
          <Card title="Frequently asked questions" description={PLACEHOLDER_HINT} preview="/faq">
            <ListEditor items={c.faq} max={40} blank={{ q: "", a: "" }} addLabel="Add question" onChange={(faq) => set("faq", faq)} render={(f, up) => (
              <div className="space-y-3">
                <Input label="Question" value={f.q} maxLength={200} onChange={(e) => up({ q: e.target.value })} />
                <Textarea label="Answer" rows={3} maxLength={1500} value={f.a} onChange={(e) => up({ a: e.target.value })} />
              </div>
            )} />
            <ResetBtn onClick={() => setResetting("faq")} />
          </Card>
        )}

        {tab === "footer" && (
          <>
            <Card title="Footer" description="Shop phone, address and opening hours are edited in Settings → Store details.">
              {field("footer", "tagline", { label: "Short description", rows: 2 })}
              {field("footer", "copyright", { label: "Copyright line", hint: "The year is added automatically" })}
            </Card>
            <Card title="Social links" description="Paste full links. Empty ones are hidden.">
              <div className="grid gap-4 sm:grid-cols-2">
                {field("socials", "instagram", { label: "Instagram", placeholder: "https://instagram.com/yourbakery", type: "url" })}
                {field("socials", "telegram", { label: "Telegram", placeholder: "https://t.me/yourbakery", type: "url" })}
                {field("socials", "facebook", { label: "Facebook", placeholder: "https://facebook.com/yourbakery", type: "url" })}
                {field("socials", "tiktok", { label: "TikTok", placeholder: "https://tiktok.com/@yourbakery", type: "url" })}
              </div>
              <ResetBtn onClick={() => setResetting("footer")} />
            </Card>
          </>
        )}
      </fieldset>

      {isAdmin && (
        <div className={cn("sticky bottom-4 z-20 flex justify-end transition", dirty ? "opacity-100" : "pointer-events-none opacity-0")}>
          <div className="flex gap-2 rounded-2xl bg-cocoa p-2 shadow-xl">
            <Button type="button" variant="ghost" className="text-white hover:bg-white/10" onClick={() => setC(initial)}>Discard</Button>
            <Button type="submit" variant="gold" loading={save.isPending}>Publish changes</Button>
          </div>
        </div>
      )}

      <ConfirmDialog open={Boolean(resetting)} onClose={() => setResetting(null)} onConfirm={() => resetSection(resetting)} title="Restore the original text?" confirmLabel="Restore">
        This section goes back to the text and pictures it had when the site was built. Nothing changes on the live site until you press Publish.
      </ConfirmDialog>
    </form>
  )
}
