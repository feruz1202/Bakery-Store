import { useAuth } from "../context/AuthContext"
import { useSettings } from "../hooks/queries"
import { useCards } from "./payments"

/** How long "Maybe later" on the sign-up popup keeps it away. */
export const SIGNUP_PROMPT_EVERY_HOURS = 48

const DISMISSED = "farine.signupPrompt.dismissedAt"
const read = (store, k) => { try { return store.getItem(k) } catch { return null } }
const write = (store, k, v) => { try { store.setItem(k, v) } catch { /* private mode */ } }

export const signupPrompt = {
  snoozed: () => Date.now() - Number(read(localStorage, DISMISSED) || 0) < SIGNUP_PROMPT_EVERY_HOURS * 3600e3,
  snooze: () => write(localStorage, DISMISSED, String(Date.now())),
  shownThisVisit: () => read(sessionStorage, "farine.signupPrompt.shown") === "1",
  markShown: () => write(sessionStorage, "farine.signupPrompt.shown", "1"),
  pageViews: () => Number(read(sessionStorage, "farine.pageViews") || 0),
  countPage: () => write(sessionStorage, "farine.pageViews", String(Number(read(sessionStorage, "farine.pageViews") || 0) + 1)),
}

export const profileBanner = {
  dismissedThisVisit: () => read(sessionStorage, "farine.profileBanner.dismissed") === "1",
  dismiss: () => write(sessionStorage, "farine.profileBanner.dismissed", "1"),
}

/**
 * What a customer's profile is still missing. Sign-up already has name, email and password,
 * so "complete" means a phone, a delivery address and (when online card payments are on) a card.
 */
export function useProfileSteps() {
  const { user } = useAuth()
  const { data: s } = useSettings()
  const customer = user && user.role === "customer"
  const cardsOn = Boolean(customer && s?.payments?.cards)
  const cards = useCards(cardsOn)
  if (!customer) return null
  const steps = [
    { key: "phone", label: "Add your phone number", why: "so the courier can reach you", done: Boolean(user.phone), to: "/account" },
    { key: "address", label: "Save a delivery address", why: "so checkout fills itself in", done: user.addresses?.length > 0, to: "/account/addresses" },
  ]
  if (cardsOn) steps.push({ key: "card", label: "Save a card", why: "to pay in one tap", done: (cards.data?.length || 0) > 0, to: "/account/cards", loading: cards.isLoading })
  const done = steps.filter((x) => x.done).length
  return { steps, done, total: steps.length, complete: done === steps.length, loading: steps.some((x) => x.loading) }
}
