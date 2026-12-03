import { useEffect, useRef, useState } from "react"
import { cn } from "../lib/format"

// The Hairline figure "rack" (made with the hairline-create skill on the
// @lucasmarkes/hairline kernel). Both files are served unchanged from /public/hairline;
// this wrapper does what the package's bench does: inject the styles, make the svg, mount.

let loading = null
function loadFigure() {
  if (loading) return loading
  loading = new Promise((resolve, reject) => {
    const add = (src, type) =>
      new Promise((res, rej) => {
        const s = document.createElement("script")
        s.src = src
        if (type) s.type = type
        s.onload = res
        s.onerror = () => rej(new Error(`Could not load ${src}`))
        document.head.appendChild(s)
      })
    window.hairline = (figure) => resolve(figure)
    add("/hairline/kernel.js").then(() => add("/hairline/rack.js", "module")).catch(reject)
  })
  return loading
}

export default function HairlineRack({ className, onRead }) {
  const stageRef = useRef(null)
  const [failed, setFailed] = useState(false)
  const readRef = useRef(onRead)
  useEffect(() => { readRef.current = onRead })

  useEffect(() => {
    let handle = null
    let svg = null
    let cancelled = false
    loadFigure()
      .then((figure) => {
        const stage = stageRef.current
        if (cancelled || !stage) return
        const HL = window.HL
        HL.inject(document)
        stage.setAttribute("data-hairline", figure.name)
        stage.setAttribute("aria-label", figure.means)
        svg = HL.mk("svg", { viewBox: "0 0 400 320", "aria-hidden": "true" }, stage)
        const read = { set textContent(v) { readRef.current?.(v) }, get textContent() { return "" } }
        handle = figure.mount({ stage, svg, read }, figure.range[1])
      })
      .catch(() => !cancelled && setFailed(true))
    return () => {
      cancelled = true
      handle?.destroy()
      svg?.remove()
    }
  }, [])

  if (failed) return null
  return <div ref={stageRef} role="img" className={cn("hairline-rack w-full", className)} />
}
