import { cn } from "../lib/format"

// Adapted from 21st.dev "Ticket Confirmation Card" (ravikatiyar162): the perforated
// stub and the seeded barcode, rebuilt as a paper bakery ticket in the site's tokens.

const hash = (s) => [...String(s)].reduce((a, c) => ((a << 5) - a + c.charCodeAt(0)) | 0, 0)

function Barcode({ value }) {
  const seed = hash(value)
  const rand = (n) => {
    const x = Math.sin(seed + n) * 10000
    return x - Math.floor(x)
  }
  const bars = Array.from({ length: 44 }, (_, i) => (rand(i) > 0.7 ? 2.4 : 1.2))
  let x = 0
  const rects = bars.map((w, i) => {
    const r = <rect key={i} x={x} y="0" width={w} height="28" />
    x += w + 1.4
    return r
  })
  return (
    <svg viewBox={`0 0 ${x} 28`} className="h-7 w-full fill-current text-cocoa" preserveAspectRatio="none" aria-hidden="true">
      {rects}
    </svg>
  )
}

/**
 * A paper ticket. `rows` are [label, value] pairs; `code` seeds the barcode and is printed under it.
 */
export default function OrderTicket({ title, note, rows = [], code, stamp, className, children }) {
  return (
    <div className={cn("stock relative w-full max-w-xs rounded-[14px] text-sm", className)}>
      <div className="px-5 pb-4 pt-5">
        <div className="flex items-start justify-between gap-3">
          <p className="font-display text-lg font-medium leading-tight">{title}</p>
          {stamp && <span className="shrink-0 -rotate-6 rounded-md border-2 border-gold/70 px-2 py-0.5 text-sm font-semibold text-gold">{stamp}</span>}
        </div>
        {note && <p className="mt-1 text-muted">{note}</p>}
        {rows.length > 0 && (
          <dl className="mt-4 space-y-2">
            {rows.map(([k, v]) => (
              <div key={k} className="flex items-baseline justify-between gap-4">
                <dt className="text-muted">{k}</dt>
                <dd className="text-right font-medium tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
        )}
        {children}
      </div>
      {code && (
        <>
          {/* the tear line, with a notch cut from each edge */}
          <div className="relative">
            <span className="absolute -left-2 top-1/2 size-4 -translate-y-1/2 rounded-full bg-[var(--ticket-ground,var(--color-paper))]" />
            <span className="absolute -right-2 top-1/2 size-4 -translate-y-1/2 rounded-full bg-[var(--ticket-ground,var(--color-paper))]" />
            <div className="perforation mx-4" />
          </div>
          <div className="px-5 pb-4 pt-3">
            <Barcode value={code} />
            <p className="mt-1.5 text-center font-mono text-xs text-muted">{code}</p>
          </div>
        </>
      )}
    </div>
  )
}
