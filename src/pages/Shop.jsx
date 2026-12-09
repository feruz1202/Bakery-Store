import { useEffect, useRef, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { Search, SlidersHorizontal, X, PackageSearch } from "lucide-react"
import { api } from "../lib/api"
import { useCategories, useDebounced, useDocumentTitle } from "../hooks/queries"
import { cn } from "../lib/format"
import { useFlip } from "../lib/motion"
import ProductCard, { ProductCardSkeleton } from "../components/ProductCard"
import { Button, EmptyState, ErrorState, Pagination } from "../components/ui"

const SORTS = [
  { value: "", label: "Featured" },
  { value: "popular", label: "Best selling" },
  { value: "newest", label: "Newest" },
  { value: "rating", label: "Top rated" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "name", label: "Name A–Z" },
]
const DIETARY = [
  { value: "vegan", label: "Vegan" },
  { value: "glutenFree", label: "Gluten-free" },
  { value: "nutFree", label: "Nut-free" },
]

export default function Shop() {
  const [params, setParams] = useSearchParams()
  const category = params.get("category") || "all"
  const sort = params.get("sort") || ""
  // animated sorting: cards glide to their new places when the order changes
  const grid = useRef(null)
  useFlip(grid)
  const page = Number(params.get("page")) || 1
  const dietary = (params.get("dietary") || "").split(",").filter(Boolean)
  const inStock = params.get("inStock") === "true"
  const minPrice = params.get("minPrice") || ""
  const maxPrice = params.get("maxPrice") || ""

  const [search, setSearch] = useState(params.get("q") || "")
  const q = useDebounced(search)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const cats = useCategories()

  const update = (patch, resetPage = true) => {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(patch)) {
      if (v === "" || v == null || v === false || v === "all" || (Array.isArray(v) && !v.length)) next.delete(k)
      else next.set(k, Array.isArray(v) ? v.join(",") : String(v))
    }
    if (resetPage) next.delete("page")
    setParams(next, { replace: true })
  }

  // Sync debounced search box → URL; and URL → box when navigating from the header search
  const pushedQ = useRef(params.get("q") || "")
  useEffect(() => {
    if ((params.get("q") || "") !== q) {
      pushedQ.current = q
      update({ q })
    }
  }, [q]) // eslint-disable-line react-hooks/exhaustive-deps
  const urlQ = params.get("q") || ""
  useEffect(() => {
    // Only adopt URL changes that didn't come from this box (e.g. header search)
    if (urlQ !== pushedQ.current) {
      pushedQ.current = urlQ
      setSearch(urlQ)
    }
  }, [urlQ])

  const activeCat = cats.data?.find((c) => c.slug === category)
  useDocumentTitle(activeCat ? activeCat.name : "Shop")

  const query = { category, sort, page, q: urlQ, dietary: dietary.join(","), inStock: inStock || undefined, minPrice, maxPrice, limit: 12 }
  const { data, isLoading, isError, error, refetch, isPlaceholderData } = useQuery({
    queryKey: ["products", query],
    queryFn: ({ signal }) => api("/products", { params: query, signal }),
    placeholderData: keepPreviousData,
  })

  const activeFilters = dietary.length + (inStock ? 1 : 0) + (minPrice || maxPrice ? 1 : 0)
  const clearAll = () => {
    setSearch("")
    setParams(new URLSearchParams(), { replace: true })
  }

  const filtersPanel = (
    <div className="space-y-7">
      <div>
        <h3 className="mb-3 text-sm font-semibold">Category</h3>
        <div className="flex flex-col gap-1">
          {[{ slug: "all", name: "All products" }, ...(cats.data || [])].map((c) => (
            <button key={c.slug} onClick={() => update({ category: c.slug })} className={cn("flex items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition", category === c.slug ? "bg-cocoa text-white" : "hover:bg-cream")}>
              {c.name}
              {c.productCount != null && <span className={cn("text-xs", category === c.slug ? "text-white/70" : "text-muted")}>{c.productCount}</span>}
            </button>
          ))}
        </div>
      </div>
      <div>
        <h3 className="mb-3 text-sm font-semibold">Price (so'm)</h3>
        <div className="flex items-center gap-2">
          <input key={`min-${minPrice}`} type="number" min="0" inputMode="numeric" placeholder={String(data?.meta?.priceRange?.min ?? "Min")} defaultValue={minPrice} onBlur={(e) => update({ minPrice: e.target.value })} className="input" aria-label="Minimum price" />
          <span className="text-muted">to</span>
          <input key={`max-${maxPrice}`} type="number" min="0" inputMode="numeric" placeholder={String(data?.meta?.priceRange?.max ?? "Max")} defaultValue={maxPrice} onBlur={(e) => update({ maxPrice: e.target.value })} className="input" aria-label="Maximum price" />
        </div>
      </div>
      <div>
        <h3 className="mb-3 text-sm font-semibold">Dietary</h3>
        <div className="space-y-2">
          {DIETARY.map((d) => (
            <label key={d.value} className="flex cursor-pointer items-center gap-2.5 text-sm">
              <input type="checkbox" className="size-4" checked={dietary.includes(d.value)} onChange={(e) => update({ dietary: e.target.checked ? [...dietary, d.value] : dietary.filter((x) => x !== d.value) })} />
              {d.label}
            </label>
          ))}
          <label className="flex cursor-pointer items-center gap-2.5 pt-2 text-sm">
            <input type="checkbox" className="size-4" checked={inStock} onChange={(e) => update({ inStock: e.target.checked })} />
            In stock only
          </label>
        </div>
      </div>
      {(activeFilters > 0 || category !== "all" || urlQ) && <Button variant="soft" size="sm" className="w-full" onClick={clearAll}>Clear all filters</Button>}
    </div>
  )

  return (
    <div className="container-page py-10">
      <div className="mb-8">
        <h1 className="h-display text-display-s">{activeCat?.name || "All products"}</h1>
        {activeCat?.description && <p className="mt-2 text-muted">{activeCat.description}</p>}
      </div>

      <div className="flex gap-10">
        <aside className="hidden w-60 shrink-0 lg:block">{filtersPanel}</aside>

        <div className="min-w-0 flex-1">
          <div className="mb-6 flex flex-wrap items-center gap-3">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products…" aria-label="Search products" className="input pl-10" />
              {search && <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted" aria-label="Clear search"><X className="size-4" /></button>}
            </div>
            <Button variant="soft" className="lg:hidden" onClick={() => setFiltersOpen(true)}>
              <SlidersHorizontal className="size-4" /> Filters {activeFilters > 0 && <span className="rounded-full bg-cocoa px-1.5 text-xs text-white">{activeFilters}</span>}
            </Button>
            <select value={sort} onChange={(e) => update({ sort: e.target.value })} aria-label="Sort products" className="input w-auto">
              {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>

          {/* Category chips on mobile */}
          <div className="scrollbar-none -mx-4 mb-6 flex gap-2 overflow-x-auto px-4 lg:hidden">
            {[{ slug: "all", name: "All" }, ...(cats.data || [])].map((c) => (
              <button key={c.slug} onClick={() => update({ category: c.slug })} className={cn("shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium", category === c.slug ? "border-cocoa bg-cocoa text-white" : "border-line bg-white")}>
                {c.name}
              </button>
            ))}
          </div>

          {data && <p className="mb-4 text-sm text-muted">{data.meta.total} {data.meta.total === 1 ? "product" : "products"}{urlQ && <> for “<strong className="text-cocoa">{urlQ}</strong>”</>}</p>}

          {isError ? (
            <ErrorState error={error} onRetry={refetch} />
          ) : isLoading ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <ProductCardSkeleton key={i} />)}</div>
          ) : data.items.length === 0 ? (
            <EmptyState icon={PackageSearch} title="No products found" action={<Button variant="soft" onClick={clearAll}>Clear filters</Button>}>
              Try a different search or remove some filters.
            </EmptyState>
          ) : (
            <>
              <div ref={grid} className={cn("grid grid-cols-2 gap-3 transition-opacity sm:gap-5 md:grid-cols-3", isPlaceholderData && "opacity-60")}>
                {data.items.map((p) => <ProductCard key={p._id} product={p} />)}
              </div>
              <div className="mt-10">
                <Pagination page={page} pages={data.meta.pages} onChange={(p) => { update({ page: p }, false); window.scrollTo({ top: 0, behavior: "smooth" }) }} />
              </div>
            </>
          )}
        </div>
      </div>

      {filtersOpen && (
        <div className="fixed inset-0 z-[70] lg:hidden">
          <div className="absolute inset-0 bg-cocoa/40" onClick={() => setFiltersOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-3xl bg-paper p-6 animate-fade-in">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="h-display text-xl">Filters</h2>
              <button onClick={() => setFiltersOpen(false)} aria-label="Close filters" className="grid size-10 place-items-center rounded-lg hover:bg-cream"><X className="size-5" /></button>
            </div>
            {filtersPanel}
            <Button className="mt-6 w-full" onClick={() => setFiltersOpen(false)}>Show {data?.meta.total ?? ""} results</Button>
          </div>
        </div>
      )}
    </div>
  )
}
