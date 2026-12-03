import { useEffect, useRef, useState } from "react"
import { contentIcon, fillText } from "../lib/contentIcons"
import { cn } from "../lib/format"
import HairlineRack from "./HairlineRack"

// Adapted from 21st.dev "Features With Panel" (scrollxui): a list that scrolls past a
// sticky panel. The panel holds the Hairline rack of loaves; the list is the owner's
// promises from the Website editor. The step in view is marked as you scroll.
export default function HowItsMade({ title, subtitle, promises = [], settings }) {
  const [active, setActive] = useState(0)
  const [loaf, setLoaf] = useState("rest")
  const items = useRef([])

  useEffect(() => {
    const els = items.current.filter(Boolean)
    if (!els.length || !("IntersectionObserver" in window)) return
    const io = new IntersectionObserver(
      (entries) => {
        const seen = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
        if (seen) setActive(Number(seen.target.dataset.index))
      },
      { rootMargin: "-45% 0px -45% 0px" }
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [promises.length])

  if (!promises.length) return null
  return (
    <section className="bg-cream py-20 sm:py-28" aria-labelledby="how-title">
      <div className="container-page grid gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-6 lg:sticky lg:top-24 lg:self-start">
          <h2 id="how-title" className="h-display max-w-[16ch] text-section">{title}</h2>
          {subtitle && <p className="mt-4 max-w-md text-lead text-muted">{subtitle}</p>}
          <div className="relative mt-6 max-w-xl">
            <HairlineRack onRead={setLoaf} />
            <p className="absolute bottom-3 right-4 text-sm text-muted" aria-hidden="true">
              {loaf === "rest" ? "Point at a loaf" : `Lifting ${loaf}`}
            </p>
          </div>
        </div>

        <ol className="flex flex-col gap-4 lg:col-span-6 lg:pt-40">
          {promises.map((p, i) => {
            const Icon = contentIcon(p.icon)
            const on = active === i
            return (
              <li
                key={i}
                ref={(el) => (items.current[i] = el)}
                data-index={i}
                onClick={() => setActive(i)}
                className={cn(
                  "rounded-2xl p-6 transition-[background-color,box-shadow] duration-300 sm:p-8 lg:min-h-56",
                  on ? "stock" : "bg-transparent"
                )}
              >
                <div className="flex items-center gap-3">
                  <span className={cn("grid size-9 shrink-0 place-items-center rounded-full text-sm font-semibold tabular-nums transition-colors", on ? "bg-cocoa text-white" : "bg-cream-dark text-muted")}>
                    {i + 1}
                  </span>
                  <Icon className={cn("size-[18px] transition-colors", on ? "text-gold" : "text-muted")} strokeWidth={1.5} aria-hidden="true" />
                </div>
                <h3 className="h-display mt-5 text-title">{p.title}</h3>
                <p className={cn("mt-2 max-w-md leading-relaxed transition-colors", on ? "text-cocoa-700" : "text-muted")}>{fillText(p.text, settings)}</p>
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
