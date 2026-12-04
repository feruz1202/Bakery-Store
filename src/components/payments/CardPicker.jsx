import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { CreditCard, Plus, ShieldCheck, Trash2 } from "lucide-react"
import { api } from "../../lib/api"
import { cardLabel, cardRpc, formatCardNumber, formatExpiry, saveCardToken, useCards } from "../../lib/payments"
import { cn } from "../../lib/format"
import { Button, Input, Skeleton } from "../ui"


/**
 * Two steps: card number and expiry go to Payme, which texts a code to the
 * card owner's phone; the code confirms the card and we keep only its token.
 */
export function AddCardForm({ cfg, onAdded, onCancel }) {
  const qc = useQueryClient()
  const [number, setNumber] = useState("")
  const [expire, setExpire] = useState("")
  const [code, setCode] = useState("")
  const [step, setStep] = useState("card") // card → code
  const [token, setToken] = useState(null)
  const [phone, setPhone] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const run = async (fn) => {
    setBusy(true)
    setError("")
    try { await fn() } catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  const sendCode = (e) => {
    e?.preventDefault()
    const digits = number.replace(/\D/g, "")
    if (digits.length !== 16) return setError("Enter the 16 digits on the front of your card")
    if (!/^\d{2}\/\d{2}$/.test(expire)) return setError("Enter the expiry date as MM/YY")
    run(async () => {
      const { card } = await cardRpc(cfg, "cards.create", { card: { number: digits, expire: expire.replace("/", "") }, save: true })
      const sent = await cardRpc(cfg, "cards.get_verify_code", { token: card.token })
      setToken(card.token)
      setPhone(sent?.phone || "")
      setStep("code")
    })
  }

  const confirm = (e) => {
    e?.preventDefault()
    if (!/^\d{4,6}$/.test(code)) return setError("Enter the code from the SMS")
    run(async () => {
      await cardRpc(cfg, "cards.verify", { token, code })
      const { card } = await saveCardToken(token)
      await qc.invalidateQueries({ queryKey: ["cards"] })
      onAdded?.(card)
    })
  }

  return (
    // A div, not a form: it also sits inside the checkout form. Enter runs this step instead of placing the order.
    <div onKeyDown={(e) => { if (e.key === "Enter" && e.target.tagName === "INPUT") { e.preventDefault(); if (!busy) (step === "card" ? sendCode : confirm)() } }} className="rounded-2xl border border-line bg-cream/40 p-4 sm:p-5">
      {step === "card" ? (
        <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
          <Input label="Card number" inputMode="numeric" autoComplete="cc-number" placeholder="8600 0000 0000 0000" value={number} onChange={(e) => setNumber(formatCardNumber(e.target.value))} />
          <Input label="Expires" inputMode="numeric" autoComplete="cc-exp" placeholder="MM/YY" value={expire} onChange={(e) => setExpire(formatExpiry(e.target.value))} />
        </div>
      ) : (
        <div className="max-w-xs">
          <Input label="Code from the SMS" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} hint={phone ? `Sent to ${phone}` : "Sent to the phone linked to your card"} autoFocus />
        </div>
      )}
      {error && <p className="mt-3 text-sm text-red-700" role="alert">{error}</p>}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button type="button" onClick={step === "card" ? sendCode : confirm} loading={busy}>{step === "card" ? "Send code" : "Save card"}</Button>
        {step === "code" && <button type="button" className="link text-sm" onClick={() => { setStep("card"); setCode(""); setError("") }}>Use another card</button>}
        {onCancel && <button type="button" className="text-sm text-muted hover:text-cocoa" onClick={onCancel}>Cancel</button>}
      </div>
      <p className="mt-4 flex items-start gap-2 text-xs text-muted">
        <ShieldCheck className="mt-px size-3.5 shrink-0" aria-hidden="true" />
        {cfg.mode === "demo"
          ? "Demo mode: no real card is charged. Use 8600 0691 9540 6311, expiry 03/99, SMS code 666666. A card ending in 0002 is declined."
          : "Your card is kept by Payme. We only store the last four digits."}
      </p>
    </div>
  )
}

/** Saved cards as choices, plus "add a new card". `value` is the chosen card id. */
export function CardPicker({ cfg, value, onChange }) {
  const cards = useCards()
  const [adding, setAdding] = useState(false)
  const list = cards.data || []
  const showForm = adding || (cards.isSuccess && list.length === 0)

  if (cards.isLoading) return <Skeleton className="h-16 w-full" />
  return (
    <div className="space-y-3">
      {list.length > 0 && (
        <div className="grid gap-2" role="radiogroup" aria-label="Saved cards">
          {list.map((c) => (
            <button key={c._id} type="button" role="radio" aria-checked={value === c._id} onClick={() => onChange(c._id)} className={cn("flex items-center gap-3 rounded-xl border-2 px-4 py-3 text-left transition-colors", value === c._id ? "border-cocoa bg-cyan-pale" : "border-cocoa/20 hover:border-cocoa")}>
              <CreditCard className="size-5 text-muted" aria-hidden="true" />
              <span className="font-medium tabular-nums">{cardLabel(c)}</span>
              {c.expire && <span className="ml-auto text-sm text-muted tabular-nums">{c.expire}</span>}
            </button>
          ))}
        </div>
      )}
      {showForm ? (
        <AddCardForm cfg={cfg} onAdded={(c) => { setAdding(false); onChange(c._id) }} onCancel={list.length ? () => setAdding(false) : undefined} />
      ) : (
        <button type="button" onClick={() => setAdding(true)} className="link inline-flex items-center gap-1.5 text-sm"><Plus className="size-4" aria-hidden="true" />Add a new card</button>
      )}
    </div>
  )
}

/** Account page list: cards with a remove button. */
export function SavedCardsList({ cfg }) {
  const qc = useQueryClient()
  const cards = useCards()
  const [adding, setAdding] = useState(false)
  const [removing, setRemoving] = useState(null)
  const remove = async (c) => {
    setRemoving(c._id)
    try { await api(`/payments/cards/${c._id}`, { method: "DELETE" }); await qc.invalidateQueries({ queryKey: ["cards"] }) } finally { setRemoving(null) }
  }
  if (cards.isLoading) return <Skeleton className="h-24 w-full" />
  const list = cards.data || []
  return (
    <div className="space-y-4">
      {list.length === 0 && !adding && <p className="text-muted">No saved cards yet. Save one to pay in a tap at checkout.</p>}
      {list.map((c) => (
        <div key={c._id} className="card flex items-center gap-4 p-4">
          <CreditCard className="size-5 text-muted" aria-hidden="true" />
          <div className="min-w-0">
            <p className="font-medium tabular-nums">{cardLabel(c)}</p>
            {c.expire && <p className="text-sm text-muted">Expires {c.expire}</p>}
          </div>
          <Button variant="ghost" size="sm" className="ml-auto" loading={removing === c._id} onClick={() => remove(c)} aria-label={`Remove ${cardLabel(c)}`}><Trash2 className="size-4" aria-hidden="true" />Remove</Button>
        </div>
      ))}
      {adding ? (
        <AddCardForm cfg={cfg} onAdded={() => setAdding(false)} onCancel={() => setAdding(false)} />
      ) : (
        list.length < 5 && <Button variant="outline" onClick={() => setAdding(true)}><Plus className="size-4" aria-hidden="true" />Add a card</Button>
      )}
    </div>
  )
}
