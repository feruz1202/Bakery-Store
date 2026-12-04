import { useEffect, useRef, useState } from "react"
import { Link, useLocation, useNavigate, useParams } from "react-router-dom"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { QRCodeSVG } from "qrcode.react"
import { CreditCard, ExternalLink, QrCode, Smartphone, Wallet } from "lucide-react"
import { api } from "../lib/api"
import { useDocumentTitle, useSettings } from "../hooks/queries"
import { cn, som } from "../lib/format"
import { CardPicker } from "../components/payments/CardPicker"
import { Button, ErrorState, PageLoader } from "../components/ui"

const METHODS = [
  { id: "card", label: "Card", icon: CreditCard, cfg: "cards" },
  { id: "payme", label: "Payme", icon: Wallet, cfg: "payme" },
  { id: "click", label: "Click", icon: Smartphone, cfg: "click" },
  { id: "qr", label: "QR code", icon: QrCode, cfg: "qr" },
]

function useCountdown(until) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  if (!until) return null
  const left = Math.max(0, new Date(until).getTime() - now)
  return `${Math.floor(left / 60000)}:${String(Math.floor((left % 60000) / 1000)).padStart(2, "0")}`
}

export default function Pay() {
  useDocumentTitle("Payment")
  const { orderNumber } = useParams()
  const { state } = useLocation()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { data: s } = useSettings()
  const cfg = s?.payments || {}

  const status = useQuery({
    queryKey: ["payment", orderNumber],
    queryFn: () => api(`/payments/orders/${orderNumber}`),
    select: (d) => d.payment,
    // Payme/Click tell the server, not this page: keep asking until the money arrives
    refetchInterval: (q) => (q.state.data?.payment?.paymentStatus === "pending" && q.state.data?.payment?.status !== "cancelled" ? 3000 : false),
    // …also while this tab is in the background (the customer may be paying in another tab)
    refetchIntervalInBackground: true,
  })
  const p = status.data
  const [method, setMethod] = useState(null)
  const [cardId, setCardId] = useState(null)
  const [link, setLink] = useState(null) // { url, provider, for: method }
  const [error, setError] = useState(state?.error || "")
  const current = method || p?.paymentMethod || "card"
  const left = useCountdown(p?.expiresAt)

  const start = useMutation({
    mutationFn: (body) => api(`/payments/orders/${orderNumber}`, { method: "POST", body }),
    onSuccess: (res, body) => {
      setError("")
      if (res.paid) return qc.invalidateQueries({ queryKey: ["payment", orderNumber] })
      if (body.method === "qr") setLink({ url: res.url, for: "qr" })
      else window.location.assign(res.url)
    },
    onError: (e) => setError(e.message),
  })

  // Coming straight from checkout with Payme/Click/QR chosen: open it without another click
  const autoStarted = useRef(false)
  useEffect(() => {
    if (!state?.start || autoStarted.current || !p || p.paymentStatus !== "pending" || p.status === "cancelled") return
    autoStarted.current = true
    if (["payme", "click", "qr"].includes(p.paymentMethod)) start.mutate({ method: p.paymentMethod })
  }, [state, p, start])

  // Paid: on to the thank-you page with the full order
  useEffect(() => {
    if (p?.paymentStatus !== "paid") return
    let gone = false
    api(`/orders/mine/${orderNumber}`).then(({ order }) => {
      if (gone) return
      qc.invalidateQueries({ queryKey: ["orders"] })
      navigate(`/order/${orderNumber}`, { replace: true, state: { order } })
    }, () => {})
    return () => { gone = true }
  }, [p?.paymentStatus, orderNumber, navigate, qc])

  if (status.isLoading || !s) return <PageLoader />
  if (status.isError) return <div className="container-page py-16"><ErrorState error={status.error} onRetry={status.refetch} /></div>

  if (p.status === "cancelled") {
    return (
      <div className="container-page max-w-xl py-20">
        <h1 className="h-display text-display-s">This order was cancelled</h1>
        <p className="mt-4 text-lead text-muted">It wasn’t paid in time, or the payment was cancelled, so we released the items. Nothing was charged.</p>
        <Button className="mt-8" to="/shop">Back to the shop</Button>
      </div>
    )
  }
  if (p.paymentStatus === "paid") return <PageLoader />

  const choices = METHODS.filter((m) => cfg[m.cfg])
  const choose = (id) => { setMethod(id); setError(""); setLink(null) }

  return (
    <div className="container-page grid max-w-5xl gap-10 py-12 lg:grid-cols-12 lg:py-16">
      <div className="lg:col-span-5">
        <h1 className="h-display text-display-s">Pay for your order</h1>
        <p className="mt-4 text-lead text-muted">Order <span className="font-mono text-cocoa">{p.orderNumber}</span> is saved. Pay now and we’ll start baking.</p>
        <dl className="mt-8 space-y-3 border-t border-line pt-6">
          <div className="flex justify-between gap-4"><dt className="text-muted">To pay</dt><dd className="font-display text-2xl font-medium tabular-nums">{som(p.totalPrice)}</dd></div>
          {left && <div className="flex justify-between gap-4"><dt className="text-muted">Held for you for</dt><dd className="tabular-nums">{left}</dd></div>}
        </dl>
        <p className="mt-6 text-sm text-muted">Changed your mind? <Link to={`/account/orders/${p.orderNumber}`} className="link">See the order</Link></p>
      </div>

      <div className="card p-5 sm:p-7 lg:col-span-7">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="tablist" aria-label="Payment method">
          {choices.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" role="tab" aria-selected={current === id} onClick={() => choose(id)} className={cn("flex flex-col items-center gap-1.5 rounded-xl border-2 px-2 py-3 text-sm font-medium transition-colors", current === id ? "border-cocoa bg-cyan-pale" : "border-cocoa/20 hover:border-cocoa")}>
              <Icon className="size-5" aria-hidden="true" />{label}
            </button>
          ))}
        </div>

        <div className="mt-6">
          {current === "card" && (
            <>
              <CardPicker cfg={cfg} value={cardId} onChange={setCardId} />
              <Button size="lg" className="mt-6 w-full" disabled={!cardId} loading={start.isPending} onClick={() => start.mutate({ method: "card", cardId })}>Pay {som(p.totalPrice)}</Button>
            </>
          )}

          {(current === "payme" || current === "click") && (
            <>
              <p className="text-muted">You’ll go to {current === "payme" ? "Payme" : "Click"} to pay, then come straight back here.</p>
              <Button size="lg" className="mt-6 w-full" loading={start.isPending} onClick={() => start.mutate({ method: current })}>
                Pay with {current === "payme" ? "Payme" : "Click"} <ExternalLink className="size-4" aria-hidden="true" />
              </Button>
            </>
          )}

          {current === "qr" && (
            link?.for === "qr" ? (
              <div className="flex flex-col items-center text-center">
                <div className="rounded-2xl bg-white p-4 shadow-[var(--shadow-card)]">
                  <QRCodeSVG value={link.url} size={208} fgColor="currentColor" bgColor="transparent" className="text-cocoa" level="M" title={`Payment link for order ${p.orderNumber}`} />
                </div>
                <p className="mt-5 max-w-sm text-muted">Open the Payme or Click app, or your phone’s camera, and scan. This page moves on by itself once you’ve paid.</p>
                <a href={link.url} className="link mt-4 inline-flex items-center gap-1.5 text-sm" target="_blank" rel="noreferrer">Or open the payment page here <ExternalLink className="size-3.5" aria-hidden="true" /></a>
              </div>
            ) : (
              <>
                <p className="text-muted">We’ll show a QR code for this order. Scan it with your phone to pay.</p>
                <Button size="lg" className="mt-6 w-full" loading={start.isPending} onClick={() => start.mutate({ method: "qr" })}>Show the QR code</Button>
              </>
            )
          )}

          {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800" role="alert">{error}</p>}
          {cfg.mode === "demo" && <p className="mt-5 text-xs text-muted">Demo mode: Payme, Click and the QR open a practice payment page, and no money moves.</p>}
        </div>
      </div>
    </div>
  )
}
