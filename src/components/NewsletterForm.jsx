import { useState } from "react"
import { useMutation } from "@tanstack/react-query"
import { api } from "../lib/api"
import { useToast } from "../context/ToastContext"
import { cn } from "../lib/format"
import { Button } from "./ui"

export default function NewsletterForm({ dark }) {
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
    <form onSubmit={(e) => { e.preventDefault(); m.mutate() }} className="flex gap-2">
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="your@email.com"
        aria-label="Email address"
        className={cn("input flex-1", dark && "border-white/15 bg-white/10 text-white placeholder:text-white/40 focus:bg-white/15")}
      />
      <Button type="submit" variant={dark ? "gold" : "primary"} loading={m.isPending}>Subscribe</Button>
    </form>
  )
}
