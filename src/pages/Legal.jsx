import { useDocumentTitle } from "../hooks/queries"

function Doc({ title, updated, sections }) {
  useDocumentTitle(title)
  return (
    <div className="container-page max-w-3xl py-14">
      <h1 className="h-display text-display-s">{title}</h1>
      <p className="mt-2 text-sm text-muted">Last updated {updated}</p>
      <div className="mt-10 space-y-8">
        {sections.map(([h, body]) => (
          <section key={h}>
            <h2 className="font-display text-xl">{h}</h2>
            <p className="mt-2 leading-relaxed text-cocoa/80">{body}</p>
          </section>
        ))}
      </div>
    </div>
  )
}

export function Privacy() {
  return (
    <Doc
      title="Privacy policy"
      updated="December 2026"
      sections={[
        ["What we collect", "When you order or create an account we collect your name, email, phone number and delivery address, plus your order history. We don't store payment card details."],
        ["How we use it", "Only to prepare and deliver your orders, contact you about them, and — if you subscribe — send our newsletter. We never sell your data."],
        ["Who we share it with", "Your name, phone and address are shared with our courier for delivery. Images are hosted by our media provider. Nothing else leaves our systems."],
        ["How long we keep it", "Order records are kept for accounting purposes as required by law. You can ask us to delete your account at any time."],
        ["Your rights", "You can view and update your details from My Account, unsubscribe from emails at any time, or contact us to export or delete your data."],
      ]}
    />
  )
}

export function Terms() {
  return (
    <Doc
      title="Terms of service"
      updated="December 2026"
      sections={[
        ["Orders", "An order is accepted once we confirm it. Prices are shown in Uzbek so'm and include applicable taxes. We may cancel an order if an item becomes unavailable, in which case you won't be charged."],
        ["Delivery", "We aim to deliver within your chosen window. Delays due to traffic or weather may happen and we'll keep you informed."],
        ["Payment", "Payment is made on delivery or pickup by cash, card or supported QR payment apps."],
        ["Cancellations", "You may cancel while an order is pending or confirmed. Custom cakes cancelled less than 24 hours before delivery may be charged in full."],
        ["Allergens", "Ingredients are listed for each product, but our kitchen handles common allergens and cross-contact is possible."],
        ["Coupons", "Coupons can't be exchanged for cash, may have usage limits, and only one coupon applies per order."],
      ]}
    />
  )
}
