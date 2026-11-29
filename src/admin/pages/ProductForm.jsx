import { useEffect, useState } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ArrowLeft, X } from "lucide-react"
import { api } from "../../lib/api"
import { useToast } from "../../context/ToastContext"
import { useAdminCategories as useCategories, useDocumentTitle } from "../../hooks/queries"
import { ImageUploader, PageHeader, TagInput } from "../components/shared"
import { Button, ErrorState, Input, PageLoader, Select, Textarea, Toggle } from "../../components/ui"

const EMPTY = {
  name: "", description: "", price: "", compareAtPrice: "", category: "", badge: "", image: "", images: [],
  ingredients: [], allergens: [], weight: "", stock: 0, lowStockThreshold: 5,
  inStock: true, isFeatured: false, isActive: true, dietary: { vegan: false, glutenFree: false, nutFree: false },
}
const BADGES = ["Bestseller", "Popular", "New", "Seasonal", "Sale", "Hot", "Limited"]
const ALLERGENS = ["Gluten", "Dairy", "Eggs", "Nuts", "Sesame", "Soy"]

export default function ProductForm() {
  const { id } = useParams()
  const existing = useQuery({ queryKey: ["admin", "product", id], queryFn: () => api(`/admin/products/${id}`), enabled: Boolean(id) })
  if (id && existing.isLoading) return <PageLoader />
  if (existing.isError) return <ErrorState error={existing.error} onRetry={existing.refetch} />
  const p = existing.data?.product
  const initial = p
    ? { ...EMPTY, ...p, compareAtPrice: p.compareAtPrice ?? "", badge: p.badge || "", weight: p.weight || "", dietary: { ...EMPTY.dietary, ...p.dietary } }
    : EMPTY
  // Keyed so the editor resets when switching between products
  return <ProductEditor key={id || "new"} id={id} initial={initial} />
}

function ProductEditor({ id, initial }) {
  const isNew = !id
  const navigate = useNavigate()
  const toast = useToast()
  const qc = useQueryClient()
  const cats = useCategories()
  const [form, setForm] = useState(initial)
  const [errors, setErrors] = useState({})
  const [dirty, setDirty] = useState(false)
  const category = form.category || cats.data?.[0]?.slug || ""
  useDocumentTitle(isNew ? "New product" : form.name || "Edit product")

  // Warn before leaving with unsaved changes
  useEffect(() => {
    if (!dirty) return
    const h = (e) => { e.preventDefault(); e.returnValue = "" }
    window.addEventListener("beforeunload", h)
    return () => window.removeEventListener("beforeunload", h)
  }, [dirty])

  const set = (k, v) => { setForm((f) => ({ ...f, [k]: v })); setErrors((e) => ({ ...e, [k]: undefined })); setDirty(true) }
  const ev = (k) => (e) => set(k, e.target.value)

  const save = useMutation({
    mutationFn: () => {
      const body = {
        name: form.name, description: form.description, category,
        price: Number(form.price), compareAtPrice: form.compareAtPrice === "" ? null : Number(form.compareAtPrice),
        stock: Number(form.stock), lowStockThreshold: Number(form.lowStockThreshold),
        badge: form.badge, image: form.image, images: form.images.filter(Boolean),
        ingredients: form.ingredients, allergens: form.allergens, weight: form.weight,
        inStock: form.inStock, isFeatured: form.isFeatured, isActive: form.isActive, dietary: form.dietary,
      }
      return isNew ? api("/admin/products", { method: "POST", body }) : api(`/admin/products/${id}`, { method: "PUT", body })
    },
    onSuccess: (d) => {
      setDirty(false)
      toast.success(isNew ? "Product created" : "Product saved")
      qc.invalidateQueries({ queryKey: ["admin"] })
      qc.invalidateQueries({ queryKey: ["products"] })
      qc.invalidateQueries({ queryKey: ["product"] })
      if (isNew) navigate(`/admin/products/${d.product._id}`, { replace: true })
    },
    onError: (e) => {
      toast.error(e.message)
      if (e.details) setErrors(Object.fromEntries(e.details.map((d) => [d.field.split(".")[0], d.message])))
    },
  })

  const submit = (e) => {
    e.preventDefault()
    const errs = {}
    if (form.name.trim().length < 2) errs.name = "Name is required"
    if (form.description.trim().length < 5) errs.description = "Add a short description"
    if (form.price === "" || Number(form.price) < 0 || !Number.isInteger(Number(form.price))) errs.price = "Enter a whole-number price"
    if (!category) errs.category = "Choose a category"
    if (Object.keys(errs).length) return setErrors(errs)
    save.mutate()
  }

  return (
    <form onSubmit={submit} noValidate>
      <Link to="/admin/products" className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-cocoa"><ArrowLeft className="size-4" />Products</Link>
      <PageHeader
        title={isNew ? "New product" : form.name}
        actions={<>{!isNew && <Button variant="ghost" href={`/product/${form.slug || id}`} target="_blank" rel="noreferrer">View in store</Button>}<Button type="submit" loading={save.isPending}>{isNew ? "Create product" : "Save changes"}</Button></>}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="card space-y-4 p-6">
            <Input label="Name" required value={form.name} onChange={ev("name")} error={errors.name} placeholder="Classic Sourdough" />
            <Textarea label="Description" required rows={4} value={form.description} onChange={ev("description")} error={errors.description} maxLength={2000} hint={`${form.description.length}/2000`} />
            <div className="grid gap-4 sm:grid-cols-2">
              <TagInput label="Ingredients" value={form.ingredients} onChange={(v) => set("ingredients", v)} placeholder="Flour, water, salt…" />
              <div>
                <TagInput label="Allergens" value={form.allergens} onChange={(v) => set("allergens", v)} placeholder="Gluten, dairy…" />
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {ALLERGENS.filter((a) => !form.allergens.includes(a)).map((a) => <button type="button" key={a} onClick={() => set("allergens", [...form.allergens, a])} className="rounded-md bg-cream px-2 py-0.5 text-xs hover:bg-cream-dark">+ {a}</button>)}
                </div>
              </div>
            </div>
          </section>

          <section className="card p-6">
            <h2 className="mb-4 font-semibold">Images</h2>
            <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
              <ImageUploader label="Main image" value={form.image} onChange={(v) => set("image", v)} />
              <div>
                <p className="label">Gallery</p>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-2">
                  {form.images.map((src, i) => (
                    <ImageUploader key={i} compact label="" value={src} onChange={(v) => set("images", v ? form.images.map((x, j) => (j === i ? v : x)) : form.images.filter((_, j) => j !== i))} />
                  ))}
                  {form.images.length < 6 && <ImageUploader compact label="" value="" onChange={(v) => v && set("images", [...form.images, v])} />}
                </div>
              </div>
            </div>
            <Input className="mt-4" label="…or image URL" value={form.image} onChange={ev("image")} placeholder="https://…" />
          </section>

          <section className="card grid gap-4 p-6 sm:grid-cols-3">
            <h2 className="font-semibold sm:col-span-3">Pricing & inventory</h2>
            <Input label="Price (so'm)" type="number" min="0" step="500" required value={form.price} onChange={ev("price")} error={errors.price} />
            <Input label="Compare-at price" type="number" min="0" step="500" value={form.compareAtPrice} onChange={ev("compareAtPrice")} hint="Shows a strikethrough sale price" />
            <Input label="Weight / size" value={form.weight} onChange={ev("weight")} placeholder="800 g, 6 pcs…" />
            <Input label="Stock" type="number" min="0" value={form.stock} onChange={ev("stock")} error={errors.stock} />
            <Input label="Low-stock alert at" type="number" min="0" value={form.lowStockThreshold} onChange={ev("lowStockThreshold")} />
          </section>
        </div>

        <div className="space-y-6">
          <section className="card space-y-4 p-6">
            <h2 className="font-semibold">Visibility</h2>
            <Toggle checked={form.isActive} onChange={(v) => set("isActive", v)} label="Published" description="Visible in the shop" />
            <Toggle checked={form.inStock} onChange={(v) => set("inStock", v)} label="Available for sale" description="Turn off to pause orders without changing stock" />
            <Toggle checked={form.isFeatured} onChange={(v) => set("isFeatured", v)} label="Featured" description="Show on the homepage" />
          </section>
          <section className="card space-y-4 p-6">
            <h2 className="font-semibold">Organisation</h2>
            <Select label="Category" required value={category} onChange={ev("category")} error={errors.category}>
              <option value="" disabled>Select…</option>
              {cats.data?.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
            </Select>
            <div>
              <Input label="Badge" value={form.badge} onChange={ev("badge")} placeholder="e.g. Bestseller" maxLength={30} />
              <div className="mt-1.5 flex flex-wrap gap-1">
                {BADGES.map((b) => <button type="button" key={b} onClick={() => set("badge", b)} className="rounded-md bg-cream px-2 py-0.5 text-xs hover:bg-cream-dark">{b}</button>)}
                {form.badge && <button type="button" onClick={() => set("badge", "")} className="inline-flex items-center gap-0.5 rounded-md px-2 py-0.5 text-xs text-red-600 hover:bg-red-50"><X className="size-3" />Clear</button>}
              </div>
            </div>
          </section>
          <section className="card space-y-4 p-6">
            <h2 className="font-semibold">Dietary</h2>
            {[["vegan", "Vegan"], ["glutenFree", "Gluten-free"], ["nutFree", "Nut-free"]].map(([k, l]) => (
              <Toggle key={k} checked={form.dietary[k]} onChange={(v) => set("dietary", { ...form.dietary, [k]: v })} label={l} />
            ))}
          </section>
        </div>
      </div>
    </form>
  )
}
