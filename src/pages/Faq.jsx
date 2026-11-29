import { Link } from "react-router-dom"
import { useDocumentTitle, useSettings } from "../hooks/queries"
import { som } from "../lib/format"

export default function Faq() {
  useDocumentTitle("FAQ & delivery")
  const { data: s } = useSettings()
  const faqs = [
    { q: "Where do you deliver?", a: "We deliver across all districts of Tashkent. Our couriers call you on arrival." },
    { q: "How much is delivery?", a: `Delivery costs ${som(s?.deliveryFee)} and is free for orders over ${som(s?.freeDeliveryThreshold)}. Store pickup is always free.` },
    { q: "Can I get same-day delivery?", a: `Yes — order before ${s?.sameDayCutoffHour ?? 18}:00 and choose a time window later today. You can also schedule up to two weeks ahead.` },
    { q: "How do I pay?", a: "Pay on delivery or pickup with cash, card, Payme or Click. No card details are ever entered on our website." },
    { q: "Can I change or cancel my order?", a: "You can cancel online from My Orders while the order is pending or confirmed. Once baking has started, please call us and we'll do our best to help." },
    { q: "Do you make custom cakes?", a: <>Absolutely. Send us the details through the <Link to="/contact" className="link">contact form</Link> at least 48 hours in advance.</> },
    { q: "Do your products contain allergens?", a: "Each product page lists ingredients and allergens. Our kitchen handles gluten, dairy, eggs, nuts and sesame, so we can't guarantee zero cross-contact." },
    { q: "How do I track my order?", a: <>Use the <Link to="/track" className="link">order tracker</Link> with your order number and phone, or log in to see all your orders.</> },
  ]
  return (
    <div className="container-page max-w-3xl py-14">
      <p className="eyebrow">Help centre</p>
      <h1 className="h-display mt-2 text-4xl">Frequently asked questions</h1>
      <div className="mt-10 divide-y divide-line border-y border-line">
        {faqs.map((f) => (
          <details key={f.q} className="group py-5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
              {f.q}
              <span className="text-xl text-gold transition group-open:rotate-45">+</span>
            </summary>
            <p className="mt-3 leading-relaxed text-muted">{f.a}</p>
          </details>
        ))}
      </div>
    </div>
  )
}
