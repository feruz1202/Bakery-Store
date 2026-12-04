import { useState } from "react"
import { useMutation } from "@tanstack/react-query"
import { api } from "../lib/api"
import { useToast } from "../context/ToastContext"
import { Button } from "./ui"

/** The template footer's email row: a white-edged field and the orange label+lid button. */
export default function NewsletterForm({ label }) {
  const [email, setEmail] = useState("")
  const toast = useToast()
  const m = useMutation({
    mutationFn: () => api("/newsletter", { method: "POST", body: { email } }),
    onSuccess: (d) => {
      toast.success(d.message)
      setEmail("")
    },
    onError: (e) => toast.error(e.message),
  })
  return (
    <form onSubmit={(e) => { e.preventDefault(); m.mutate() }} className="ft__news">
      {label && <label className="m-text-5" htmlFor="ft-email">{label}</label>}
      <div className="ft__row">
        <input id="ft-email" className="m-field" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" aria-label={label ? undefined : "Email address"} />
        <Button type="submit" variant="gold" lid loading={m.isPending}>Subscribe</Button>
      </div>
    </form>
  )
}
