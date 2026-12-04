import { useEffect } from "react"

// React port of the 8B bakery template's inline "motion kit" (MIT, see styles/template.css).
// The CSS does the animating (scroll-driven animations under html[data-8b-live]); this only
// numbers items, marks elements as they come into view, and measures the distances some
// scenes start from. Without data-8b-live (reduced motion, or no scroll-driven animation
// support) nothing runs and every section shows its finished layout.

const live = () => typeof document !== "undefined" && document.documentElement.hasAttribute("data-8b-live")

function number(root) {
  root.querySelectorAll("[data-8b-items]").forEach((group) => {
    let items
    try { items = [...group.querySelectorAll(group.getAttribute("data-8b-items"))] } catch { return }
    items.forEach((item, index) => { item.style.setProperty("--i", index); item.style.setProperty("--n", items.length) })
  })
}

/** Oven list: the line nearest the middle of the screen is widest, heaviest and darkest. */
function ovenDial(section) {
  const items = [...section.querySelectorAll(".ov__item")]
  if (!items.length) return { measure() {}, update() {} }
  const ranges = items.map((item) => { const r = document.createRange(); r.selectNodeContents(item); return r })
  const zero = () => items.map(() => 0)
  const offsets = zero(), narrow = zero(), half = zero(), full = zero()
  const steps = 20
  let viewport = innerHeight, origin = 0
  const width = (i, t) => narrow[i] * (1 - t) * (1 - 2 * t) + 4 * half[i] * t * (1 - t) + full[i] * t * (2 * t - 1)
  const update = () => {
    const top = origin - scrollY, middle = viewport * 0.5, reach = viewport * 0.34
    items.forEach((item, i) => {
      const d = Math.max(0, 1 - Math.abs(top + offsets[i] - middle) / reach)
      const k = d * d * (3 - 2 * d), q = Math.round(k * steps) / steps
      item.style.setProperty("--ov-k", k.toFixed(2))
      item.style.setProperty("--ov-q", q.toFixed(2))
      item.style.setProperty("--ov-s", (width(i, k) / width(i, q)).toFixed(4))
    })
  }
  const measure = () => {
    section.removeAttribute("data-dial")
    viewport = innerHeight
    const base = section.getBoundingClientRect().top
    origin = Math.round(base + scrollY)
    const boxes = items.map((item) => item.getBoundingClientRect())
    ranges.forEach((r, i) => { full[i] = r.getBoundingClientRect().width })
    boxes.forEach((box, i) => {
      offsets[i] = box.top - base + box.height / 2
      items[i].style.setProperty("--ov-h", box.height.toFixed(2) + "px")
      items[i].style.setProperty("--ov-s", "1")
      items[i].style.setProperty("--ov-q", "0.00")
    })
    section.setAttribute("data-dial", "")
    ranges.forEach((r, i) => { narrow[i] = r.getBoundingClientRect().width })
    items.forEach((item) => item.style.setProperty("--ov-q", "0.50"))
    ranges.forEach((r, i) => { half[i] = r.getBoundingClientRect().width })
    items.forEach((_, i) => { if (!(narrow[i] > 0 && half[i] > 0 && full[i] > 0)) narrow[i] = half[i] = full[i] = 1 })
    update()
  }
  return { measure, update }
}

/**
 * Runs the template's scenes inside `rootRef`. `deps` re-measures when content arrives
 * (products, settings), since the homepage fills in after its data loads.
 */
export function useTemplateMotion(rootRef, deps = []) {
  useEffect(() => {
    const root = rootRef.current
    if (!root || !live()) return
    const cleanups = []
    const measures = []
    const remeasure = () => requestAnimationFrame(() => { number(root); measures.forEach((fn) => fn()) })

    // "is-in": pop / scribble / tumble play once an element is 88% of the way up the screen
    const pending = new Set(root.querySelectorAll("[data-8b-motion]"))
    const check = () => {
      pending.forEach((el) => {
        if (el.getBoundingClientRect().top < innerHeight * 0.88) { el.classList.add("is-in"); pending.delete(el) }
      })
    }

    // steps: cards are dealt from the middle of the fan
    const fan = root.querySelector("#steps .st__fan")
    if (fan) {
      const cards = [...fan.querySelectorAll(".st__card")]
      measures.push(() => cards.forEach((c) => c.style.setProperty("--steps-deal-x", fan.offsetWidth / 2 - (c.offsetLeft + c.offsetWidth / 2) + "px")))
    }
    // why: stickers scatter from behind the round mark
    const why = root.querySelector("#why")
    if (why) {
      const mark = why.querySelector(".wy__mark")
      const stickers = [...why.querySelectorAll(".wy__sticker")]
      measures.push(() => stickers.forEach((el) => {
        el.style.setProperty("--why-from-x", mark.offsetLeft + mark.offsetWidth / 2 - (el.offsetLeft + el.offsetWidth / 2) + "px")
        el.style.setProperty("--why-from-y", mark.offsetTop + mark.offsetHeight / 2 - (el.offsetTop + el.offsetHeight / 2) + "px")
      }))
    }
    // oven: the dial follows the scroll
    const oven = root.querySelector("#oven")
    let dial = null
    if (oven) {
      dial = ovenDial(oven)
      measures.push(dial.measure)
    }

    let queued = false
    const onScroll = () => {
      if (queued) return
      queued = true
      requestAnimationFrame(() => { queued = false; check(); dial?.update() })
    }
    addEventListener("scroll", onScroll, { passive: true })
    cleanups.push(() => removeEventListener("scroll", onScroll))
    const ro = new ResizeObserver(remeasure)
    ro.observe(root)
    cleanups.push(() => ro.disconnect())
    document.fonts?.ready.then(remeasure)
    number(root)
    measures.forEach((fn) => fn())
    check()
    return () => cleanups.forEach((fn) => fn())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}
