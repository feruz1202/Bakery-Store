import { useDocumentTitle, useSettings } from "../../hooks/queries"
import { SavedCardsList } from "../../components/payments/CardPicker"
import { PageLoader } from "../../components/ui"

export default function Cards() {
  useDocumentTitle("Payment cards")
  const { data: s } = useSettings()
  if (!s) return <PageLoader />
  const cfg = s.payments || {}
  return (
    <div>
      <h2 className="h-display text-section">Payment cards</h2>
      <p className="mt-2 max-w-xl text-muted">Cards are kept by Payme. We only see the last four digits, and you can remove a card at any time.</p>
      <div className="mt-8 max-w-xl">
        {cfg.cards ? <SavedCardsList cfg={cfg} /> : <p className="text-muted">Online card payments aren’t switched on yet.</p>}
      </div>
    </div>
  )
}
