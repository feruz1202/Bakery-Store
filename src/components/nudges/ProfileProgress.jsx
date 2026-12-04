import { Link, useLocation } from "react-router-dom"
import { Check, X } from "lucide-react"
import { profileBanner, useProfileSteps } from "../../lib/profileNudges"
import { cn } from "../../lib/format"
import { useState } from "react"

/** "Your profile is 2/3 complete" with a step for each missing piece (account page). */
export function ProfileProgress({ className }) {
  const p = useProfileSteps()
  if (!p || p.loading || p.complete) return null
  return (
    <section className={cn("rounded-[18px] bg-honey p-5 shadow-[var(--shadow-card)] sm:p-6", className)} aria-labelledby="profile-progress">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="note">Almost there</p>
          <h2 id="profile-progress" className="h-display mt-1 text-2xl">Your profile is {p.done}/{p.total} complete</h2>
        </div>
        <div className="h-3 w-40 overflow-hidden rounded-full border-2 border-cocoa bg-white" role="progressbar" aria-valuemin={0} aria-valuemax={p.total} aria-valuenow={p.done} aria-label="Profile complete">
          <div className="h-full bg-magenta transition-[width] duration-500" style={{ width: `${(p.done / p.total) * 100}%` }} />
        </div>
      </div>
      <ul className="mt-4 grid gap-2 sm:grid-cols-3">
        {p.steps.map((st) => (
          <li key={st.key}>
            {st.done ? (
              <span className="flex h-full items-center gap-2.5 rounded-[12px] bg-white/60 px-3.5 py-3 font-display text-sm font-bold text-ink-2">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-cocoa text-white"><Check className="size-3.5" /></span>
                <span className="line-through decoration-2">{st.label}</span>
              </span>
            ) : (
              <Link to={st.to} className="flex h-full items-center gap-2.5 rounded-[12px] border-2 border-cocoa bg-white px-3.5 py-3 transition-transform hover:-rotate-1">
                <span className="size-6 shrink-0 rounded-full border-2 border-dashed border-cocoa" />
                <span><span className="block font-display text-sm font-bold leading-tight">{st.label}</span><span className="text-xs text-ink-2">{st.why}</span></span>
              </Link>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

// Pages where the reminder would distract, or that already show the progress card
const QUIET = /^\/(checkout|pay|order|account|admin)/

/** One gentle reminder per visit for signed-in customers whose profile isn't complete. */
export function ProfileBanner() {
  const p = useProfileSteps()
  const { pathname } = useLocation()
  const [hidden, setHidden] = useState(profileBanner.dismissedThisVisit)
  if (!p || p.loading || p.complete || hidden || QUIET.test(pathname)) return null
  const next = p.steps.find((s) => !s.done)
  const close = () => { profileBanner.dismiss(); setHidden(true) }
  return (
    <div className="mx-3 mb-3 flex items-center gap-3 rounded-[18px] bg-pink-pale px-4 py-3 sm:px-5" role="status">
      <span className="m-burst !size-10 !shrink-0 !p-0 !text-sm" aria-hidden="true">{p.done}/{p.total}</span>
      <p className="min-w-0 flex-1 text-[15px]">
        <span className="font-display font-bold">Finish your profile</span> and next time checkout is one tap.{" "}
        <Link to={next.to} onClick={close} className="link whitespace-nowrap">{next.label}</Link>
      </p>
      <button onClick={close} aria-label="Hide this reminder" className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-white"><X className="size-4" /></button>
    </div>
  )
}

/** Small dot on the header's name button while the profile has gaps. */
export function ProfileDot() {
  const p = useProfileSteps()
  if (!p || p.loading || p.complete) return null
  return <span className="absolute -right-0.5 -top-0.5 size-3 rounded-full border-2 border-white bg-magenta" aria-hidden="true" />
}
