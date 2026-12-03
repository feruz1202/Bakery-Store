import { useState } from "react"
import { Link, useParams, useSearchParams } from "react-router-dom"
import { useMutation, useQuery } from "@tanstack/react-query"
import { api } from "../lib/api"
import { useDocumentTitle } from "../hooks/queries"
import { som } from "../lib/format"
import { Button, ErrorState, PageLoader } from "../components/ui"

// Stands in for the Payme / Click checkout page while PAYMENTS_MODE=demo.
// No login: in real life this page is opened by whoever scanned the QR.
export default function DemoCheckout() {
  useDocumentTitle("Practice payment")
  const { orderNumber } = useParams()
  const [params] = useSearchParams()
  const provider = params.get("provider") === "click" ? "click" : "payme"
  const name = provider === "click" ? "Click" : "Payme"
  const [done, setDone] = useState(null)

  const order = useQuery({ queryKey: ["demo-checkout", orderNumber], queryFn: () => api(`/payments/demo/checkout/${orderNumber}`) })
  const act = useMutation({
    mutationFn: (outcome) => api("/payments/demo/checkout", { method: "POST", body: { orderNumber, provider, outcome } }),
    onSuccess: (_, outcome) => setDone(outcome),
  })

  if (order.isLoading) return <PageLoader />
  if (order.isError) return <div className="container-page py-16"><ErrorState error={order.error} onRetry={order.refetch} /></div>
  const o = order.data
  const paid = done === "pay" || o.paymentStatus === "paid"

  return (
    <div className="container-page max-w-md py-16">
      <div className="card p-7">
        <p className="text-sm text-muted">Practice {name} checkout · no real money</p>
        <h1 className="h-display mt-3 text-section">{paid ? "Paid" : done === "cancel" ? "Payment cancelled" : `Pay ${som(o.totalPrice)}`}</h1>
        <p className="mt-2 text-muted">Farine &amp; Co. · order <span className="font-mono">{o.orderNumber}</span></p>
        {paid ? (
          <p className="mt-6">The bakery has been told. If you scanned a QR code, the checkout screen will move on by itself.</p>
        ) : done === "cancel" ? (
          <p className="mt-6 text-muted">Nothing was charged. You can go back and choose another way to pay.</p>
        ) : o.status === "cancelled" ? (
          <p className="mt-6 text-muted">This order was cancelled and can’t be paid.</p>
        ) : (
          <div className="mt-8 flex flex-col gap-3">
            <Button size="lg" loading={act.isPending && act.variables === "pay"} onClick={() => act.mutate("pay")}>Pay {som(o.totalPrice)}</Button>
            <Button variant="ghost" loading={act.isPending && act.variables === "cancel"} onClick={() => act.mutate("cancel")}>Cancel</Button>
            {act.isError && <p className="text-sm text-red-700" role="alert">{act.error.message}</p>}
          </div>
        )}
        {(paid || done === "cancel") && <Link to={`/pay/${o.orderNumber}`} className="link mt-6 inline-block">Back to the bakery</Link>}
      </div>
    </div>
  )
}
