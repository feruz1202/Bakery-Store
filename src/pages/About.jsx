import { Leaf, MapPin, HandHeart, Users } from "lucide-react"
import { useDocumentTitle } from "../hooks/queries"
import { Button } from "../components/ui"

const VALUES = [
  { icon: Leaf, title: "Sustainable", text: "100% compostable packaging and zero food waste through daily donation partnerships." },
  { icon: MapPin, title: "Local", text: "We source from nearby farms and employ from the neighbourhood." },
  { icon: HandHeart, title: "Handmade", text: "No shortcuts. Every step from flour to finish is done by human hands with care." },
  { icon: Users, title: "Community", text: "We bake to bring people together. Every purchase supports a place of joy and belonging." },
]
const TEAM = [
  { name: "Marie Fontaine", role: "Founder & Head Baker", note: "37 years of sourdough mastery", img: "/employee.jpg" },
  { name: "Aziz Karimov", role: "Pastry Chef", note: "Trained at Le Cordon Bleu, Paris", img: "/farhad-ibrahimzade-dll9fcu8NLk-unsplash.jpg" },
  { name: "Nodira Usmonova", role: "Cake Designer", note: "Award-winning wedding cake designer", img: "/berry-cake.jpg" },
]

export default function About() {
  useDocumentTitle("Our story")
  return (
    <>
      <section className="bg-cream py-20 text-center">
        <div className="container-page max-w-3xl">
          <p className="eyebrow">Our story</p>
          <h1 className="h-display mt-3 text-5xl">Baked with heart since 1987</h1>
          <p className="mt-5 text-lg text-muted">A family tradition rooted in craftsmanship, community, and the simple joy of a perfectly baked loaf.</p>
        </div>
      </section>

      <section className="container-page grid items-center gap-12 py-20 md:grid-cols-2">
        <img src="/about-photo.jpg" alt="Our bakers at work" loading="lazy" className="aspect-[4/3] w-full rounded-3xl object-cover shadow-xl" />
        <div>
          <h2 className="h-display text-3xl">From a small kitchen to your neighbourhood</h2>
          <div className="mt-5 space-y-4 leading-relaxed text-cocoa/85">
            <p>It all started when Marie Fontaine began baking sourdough in her small apartment, sharing loaves with neighbours who quickly became devoted fans. Her passion grew into a craft, and her craft grew into Farine & Co.</p>
            <p>Today, our team of 18 bakers continues Marie's legacy with the same dedication: every single item is made by hand, every morning, using recipes passed down through three generations.</p>
            <p className="font-display text-lg italic text-gold">We believe great bread isn't just food — it's a ritual, a comfort, and a connection to something timeless.</p>
          </div>
        </div>
      </section>

      <section className="bg-blush py-20">
        <div className="container-page">
          <h2 className="h-display text-center text-3xl">What we stand for</h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="card p-6 text-center">
                <span className="mx-auto grid size-12 place-items-center rounded-full bg-honey/25"><Icon className="size-6" /></span>
                <h3 className="mt-4 font-display text-lg">{title}</h3>
                <p className="mt-2 text-sm text-muted">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page py-20">
        <h2 className="h-display text-center text-3xl">The people behind the bread</h2>
        <div className="mt-10 grid gap-6 sm:grid-cols-3">
          {TEAM.map((t) => (
            <div key={t.name} className="text-center">
              <img src={t.img} alt="" loading="lazy" className="mx-auto aspect-square w-full max-w-xs rounded-3xl object-cover" />
              <p className="mt-4 font-display text-lg">{t.name}</p>
              <p className="text-sm font-medium text-gold">{t.role}</p>
              <p className="text-sm text-muted">{t.note}</p>
            </div>
          ))}
        </div>
        <div className="mt-14 text-center"><Button size="lg" to="/shop">Taste the difference</Button></div>
      </section>
    </>
  )
}
