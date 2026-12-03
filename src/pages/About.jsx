import { useDocumentTitle, useSettings } from "../hooks/queries"
import { imageUrl } from "../lib/api"
import { contentIcon } from "../lib/contentIcons"
import { Button, PageLoader } from "../components/ui"

// All text and pictures here are edited in Admin → Website → About page
export default function About() {
  useDocumentTitle("Our story")
  const { data: s } = useSettings()
  const a = s?.content?.about
  if (!a) return <PageLoader />
  const paragraphs = (a.story || "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)

  return (
    <>
      <section className="bg-cream py-20 text-center">
        <div className="container-page max-w-3xl">
          <p className="eyebrow">Our story</p>
          <h1 className="h-display mt-3 text-5xl">{a.title}</h1>
          {a.subtitle && <p className="mt-5 text-lg text-muted">{a.subtitle}</p>}
        </div>
      </section>

      {(paragraphs.length > 0 || a.image) && (
        <section className="container-page grid items-center gap-12 py-20 md:grid-cols-2">
          {a.image && <img src={imageUrl(a.image)} alt="" loading="lazy" className="aspect-[4/3] w-full rounded-3xl object-cover shadow-xl" />}
          <div className={a.image ? "" : "md:col-span-2 mx-auto max-w-2xl"}>
            {a.storyTitle && <h2 className="h-display text-3xl">{a.storyTitle}</h2>}
            <div className="mt-5 space-y-4 leading-relaxed text-cocoa/85">
              {paragraphs.map((p, i) => <p key={i} className="whitespace-pre-line">{p}</p>)}
              {a.quote && <p className="font-display text-lg italic text-gold">{a.quote}</p>}
            </div>
          </div>
        </section>
      )}

      {a.values?.length > 0 && (
        <section className="bg-blush py-20">
          <div className="container-page">
            <h2 className="h-display text-center text-3xl">{a.valuesTitle}</h2>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {a.values.map((v, i) => {
                const Icon = contentIcon(v.icon)
                return (
                  <div key={i} className="card p-6 text-center">
                    <span className="mx-auto grid size-12 place-items-center rounded-full bg-honey/25"><Icon className="size-6" /></span>
                    <h3 className="mt-4 font-display text-lg">{v.title}</h3>
                    <p className="mt-2 text-sm text-muted">{v.text}</p>
                  </div>
                )
              })}
            </div>
          </div>
        </section>
      )}

      <section className="container-page py-20">
        {a.team?.length > 0 && (
          <>
            <h2 className="h-display text-center text-3xl">{a.teamTitle}</h2>
            <div className="mt-10 grid gap-6 sm:grid-cols-3">
              {a.team.map((t, i) => (
                <div key={i} className="text-center">
                  <img src={imageUrl(t.image)} alt="" loading="lazy" className="mx-auto aspect-square w-full max-w-xs rounded-3xl object-cover" />
                  <p className="mt-4 font-display text-lg">{t.name}</p>
                  <p className="text-sm font-medium text-gold">{t.role}</p>
                  <p className="text-sm text-muted">{t.note}</p>
                </div>
              ))}
            </div>
          </>
        )}
        <div className="mt-14 text-center"><Button size="lg" to="/shop">Taste the difference</Button></div>
      </section>
    </>
  )
}
