import { useState } from "react"
import { Link } from "react-router-dom"
import { useQueryClient } from "@tanstack/react-query"
import { useAuth } from "../../context/AuthContext"
import { useToast } from "../../context/ToastContext"
import { PasswordInput } from "../../pages/AuthPages"
import { Button } from "../ui"

/**
 * Thank-you page, guest orders: "save your details, just choose a password". The new account
 * takes over this order and keeps its phone and address (the server checks the order's email
 * and phone match before it hands the order over).
 */
export default function SaveDetailsCard({ order }) {
  const { user, register } = useAuth()
  const toast = useToast()
  const qc = useQueryClient()
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const a = order?.deliveryAddress
  // signed-in customers' orders are already theirs; keep the "all set" note after signing up here
  if (!a?.email || (user && !done)) return null

  const submit = async (e) => {
    e.preventDefault()
    if (password.length < 8) return setError("Use at least 8 characters")
    setBusy(true)
    setError("")
    try {
      await register({ firstName: a.firstName, lastName: a.lastName || a.firstName, email: a.email, phone: a.phone, password, claimOrder: { orderNumber: order.orderNumber, phone: a.phone } })
      qc.invalidateQueries({ queryKey: ["orders"] })
      setDone(true)
      toast.success("Account created. Your details are saved for next time.")
    } catch (err) {
      setError(err.status === 400 && /already exists/i.test(err.message) ? "exists" : err.message)
    } finally {
      setBusy(false)
    }
  }

  if (done) {
    return (
      <div className="mt-8 rounded-[18px] bg-cyan p-5">
        <p className="h-display text-2xl">You’re all set</p>
        <p className="mt-1 text-[15px]">This order, your phone and your address are saved to your account.</p>
        <Button className="mt-4" to="/account/orders">See my orders</Button>
      </div>
    )
  }
  return (
    <form onSubmit={submit} className="mt-8 rotate-[-0.6deg] rounded-[18px] bg-honey p-5 shadow-[var(--shadow-card)] sm:p-6">
      <p className="note">One more thing</p>
      <h2 className="h-display mt-1 text-2xl">Save your details for next time</h2>
      <p className="mt-1.5 text-[15px] text-ink-2">
        We’ll keep <strong className="text-cocoa">{a.email}</strong>{a.phone && <>, {a.phone}</>}{order.deliveryMethod === "delivery" && a.address && <> and your address</>}, and this order goes into your history. Just choose a password.
      </p>
      <div className="mt-4 max-w-sm">
        <PasswordInput label="Choose a password" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>
      {error === "exists" ? (
        <p className="mt-3 text-sm" role="alert">You already have an account with this email. <Link to="/login" className="link">Sign in</Link> to see this order there.</p>
      ) : error ? <p className="mt-3 text-sm text-[var(--color-error)]" role="alert">{error}</p> : null}
      <Button type="submit" className="mt-4" loading={busy}>Create my account</Button>
    </form>
  )
}
