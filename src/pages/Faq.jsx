import { Link } from "react-router-dom"
import { useDocumentTitle, useSettings } from "../hooks/queries"
import { fillText } from "../lib/contentIcons"
import { Skeleton } from "../components/ui"

// Questions are edited in Admin → Website → FAQ
export default function Faq() {
  useDocumentTitle("FAQ & delivery")
  const { data: s } = useSettings()
  const faqs = s?.content?.faq
  return (
    <div className="container-page max-w-3xl py-14">
      <p className="eyebrow">Help centre</p>
      <h1 className="h-display mt-2 text-4xl">Frequently asked questions</h1>
      <div className="mt-10 divide-y divide-line border-y border-line">
        {!faqs
          ? Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="my-5 h-6" />)
          : faqs.map((f, i) => (
              <details key={i} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                  {f.q}
                  <span className="text-xl text-gold transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 whitespace-pre-line leading-relaxed text-muted">{fillText(f.a, s)}</p>
              </details>
            ))}
      </div>
      <p className="mt-10 text-sm text-muted">
        Still have a question? <Link to="/contact" className="link">Contact us</Link> or <Link to="/track" className="link">track your order</Link>.
      </p>
    </div>
  )
}
