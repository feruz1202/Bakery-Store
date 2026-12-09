import { useEffect, useLayoutEffect, useRef, useState } from "react"

// Small interaction motions shared across the site. All of them step aside for visitors who
// ask for reduced motion (CSS transitions are already cut short by styles/base.css; these are
// the JS-driven ones, which that rule can't reach).
export const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches
const SPRING = "cubic-bezier(.3, 1.3, .5, 1)"

/**
 * FLIP: when the children of `ref` marked [data-flip="<key>"] change order, each glides from
 * its old place to its new one; newcomers fade in. Same order (just a re-render): no motion.
 */
export function useFlip(ref) {
  const prev = useRef(new Map())
  useLayoutEffect(() => {
    const root = ref.current
    if (!root) return
    const els = [...root.querySelectorAll(":scope > [data-flip]")]
    const now = new Map(els.map((el) => [el.dataset.flip, { x: el.offsetLeft, y: el.offsetTop }]))
    const before = prev.current
    prev.current = now
    const order = (m) => [...m.keys()].join("|")
    if (!before.size || order(before) === order(now) || reducedMotion()) return
    els.forEach((el) => {
      const was = before.get(el.dataset.flip)
      const at = now.get(el.dataset.flip)
      if (!was) return el.animate([{ opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1 }], { duration: 320, easing: "ease-out" })
      const dx = was.x - at.x, dy = was.y - at.y
      if (dx || dy) el.animate([{ translate: `${dx}px ${dy}px` }, { translate: "0 0" }], { duration: 450, easing: SPRING })
    })
  })
}

/** A number that counts from its previous value to `target` (stat cards). */
export function useCountUp(target, duration = 700) {
  const [shown, setShown] = useState(0)
  const at = useRef(0) // the value on screen right now: counts up from 0 on first view
  useEffect(() => {
    if (reducedMotion() || at.current === target) return
    const start = performance.now(), a = at.current
    let raf
    const tick = (t) => {
      const k = Math.min(1, (t - start) / duration)
      at.current = Math.round(a + (target - a) * (1 - (1 - k) ** 3))
      setShown(at.current)
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    // interrupted (range switched again mid-count): the next count starts from where this one got to
    return () => cancelAnimationFrame(raf)
  }, [target, duration])
  return reducedMotion() ? target : shown
}

/** Fold an element away (height and opacity), then run `done`. Used before removing a row. */
export function collapse(el, done) {
  if (!el || reducedMotion()) return done()
  const h = el.offsetHeight
  el.style.overflow = "hidden"
  el.animate([{ height: `${h}px`, opacity: 1 }, { height: "0px", opacity: 0, paddingBlock: 0 }], { duration: 260, easing: "ease-in", fill: "forwards" }).finished.then(done, done)
}

/**
 * Magnetic buttons: the template's big label+lid buttons lean a few pixels towards the
 * pointer. Mouse/trackpad only (no hover on touch), and off for reduced motion.
 */
export function initMagnetic() {
  if (typeof window === "undefined" || reducedMotion() || !matchMedia("(hover: hover) and (pointer: fine)").matches) return
  let active = null
  const release = () => { if (active) active.style.translate = ""; active = null }
  document.addEventListener("pointermove", (e) => {
    const el = e.target.closest?.(".m-btn, .m-btn-2")
    if (el !== active) release()
    if (!el) return
    active = el
    const r = el.getBoundingClientRect()
    const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2)
    const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2)
    el.style.translate = `${(dx * 5).toFixed(1)}px ${(dy * 4).toFixed(1)}px`
  }, { passive: true })
  document.addEventListener("pointerleave", release)
}
