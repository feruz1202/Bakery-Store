import { useEffect, useRef, useState } from "react"
import { Link, useLocation } from "react-router-dom"
import { X } from "lucide-react"
import { useAuth } from "../../context/AuthContext"
import { useCart } from "../../context/CartContext"
import { signupPrompt } from "../../lib/profileNudges"
import { Button } from "../ui"

// Pages where a popup would get in the way of something the visitor is already doing
const QUIET = /^\/(checkout|pay|login|register|forgot-password|reset-password|order|track|admin)/

const PERKS = [
  ["Track every order", "See what’s baking and when it’s on the way."],
  ["Check out in seconds", "Your phone and address are filled in for you."],
  ["Pay online", "Payme, Click, QR or a saved card need an account."],
  ["Keep a wishlist", "Save the bakes you want to come back for."],
]

/**
 * Invites visitors who aren't signed in to create an account. Shown at most once per visit,
 * only after they show interest (a second page, or something added to the cart), never on
 * checkout or sign-in pages, and "Maybe later" keeps it away for SIGNUP_PROMPT_EVERY_HOURS.
 */
export default function SignupPrompt() {
  const { user, ready } = useAuth()
  const { count } = useCart()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const startCount = useRef(count)
  const dialog = useRef(null)

  const lastPath = useRef(null)
  useEffect(() => {
    if (lastPath.current !== pathname) { lastPath.current = pathname; signupPrompt.countPage() }
    if (!ready || user || QUIET.test(pathname) || signupPrompt.snoozed() || signupPrompt.shownThisVisit()) return
    const added = count > startCount.current
    if (!added && signupPrompt.pageViews() < 2) return
    // a short pause, so it never lands on top of the click that triggered it
    const t = setTimeout(() => { signupPrompt.markShown(); setOpen(true) }, added ? 1800 : 4000)
    return () => clearTimeout(t)
  }, [pathname, count, ready, user])

  useEffect(() => {
    if (!open) return
    dialog.current?.focus()
    const onKey = (e) => e.key === "Escape" && later()
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [open])

  if (!open || user) return null
  function later() { signupPrompt.snooze(); setOpen(false) }

  return (
    <div className="fixed inset-0 z-[95] flex items-end justify-center p-3 sm:items-center">
      <div className="absolute inset-0 bg-midnight/55 animate-fade-in" onClick={later} />
      <div ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="signup-title" className="relative w-full max-w-[440px] rotate-[-1deg] rounded-[var(--radius-1)] bg-cyan p-6 shadow-[var(--shadow-lift)] outline-none animate-fade-in sm:p-8">
        <button onClick={later} aria-label="Close" className="m-icon absolute right-4 top-4 !size-10"><X className="size-5" /></button>
        <p className="note text-lg">Psst, fresh bread fans</p>
        <h2 id="signup-title" className="h-display mt-1 pr-10 text-[clamp(2rem,6vw,2.6rem)]">Make it yours in a minute</h2>
        <ul className="mt-5 space-y-2.5">
          {PERKS.map(([t, d], i) => (
            <li key={t} className="flex gap-3 rounded-[14px] bg-white/70 px-3.5 py-2.5">
              <span className="m-burst !size-7 !shrink-0 !p-0 !text-[13px]" aria-hidden="true">{i + 1}</span>
              <span><span className="block font-display font-bold leading-tight">{t}</span><span className="text-sm text-ink-2">{d}</span></span>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
          <Button size="lg" to="/register" onClick={() => setOpen(false)}>Create an account</Button>
          <Link to="/login" onClick={() => setOpen(false)} className="link">I already have one</Link>
        </div>
        <button onClick={later} className="mt-4 text-sm font-medium text-ink-2 underline underline-offset-4 hover:text-cocoa">Maybe later</button>
      </div>
    </div>
  )
}
