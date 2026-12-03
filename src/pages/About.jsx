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
        <h1 className="h-display text-display-s">{a.title}</h1>
          {a.subtitle && <p className="mt-5 text-lg text-muted">{a.subtitle}</p>}
        </div>
      </section>

      {(paragraphs.length > 0 || a.image) && (
        <section className="container-page grid items-center gap-12 py-20 md:grid-cols-2">
          {a.image && <img src={imageUrl(a.image)} alt="" loading="lazy" className="aspect-[4/3] w-full rounded-3xl object-cover shadow-xl" />}
          <div className={a.image ? "" : "md:col-span-2 mx-auto max-w-2xl"}>
            {a.storyTitle && <h2 className="h-display text-section">{a.storyTitle}</h2>}
            <div className="mt-5 space-y-4 leading-relaxed text-cocoa/85">
              {paragraphs.map((p, i) => <p key={i} className="whitespace-pre-line">{p}</p>)}
              {a.quote && <p className="font-display text-xl leading-snug text-cocoa-700">“{a.quote}”</p>}
            </div>
          </div>
        </section>
      )}

      {a.values?.length > 0 && (
        <section className="bg-blush py-20">
          <div className="container-page">
            <div className="grid gap-12 lg:grid-cols-12">
              <h2 className="h-display max-w-[12ch] text-section lg:col-span-4">{a.valuesTitle}</h2>
              <dl className="grid gap-x-12 gap-y-10 sm:grid-cols-2 lg:col-span-8">
                {a.values.map((v, i) => {
                  const Icon = contentIcon(v.icon)
                  return (
                    <div key={i} className="border-t border-cream-dark pt-5">
                      <dt className="flex items-center gap-2.5 font-display text-title">
                        <Icon className="size-[18px] shrink-0 text-gold" strokeWidth={1.5} aria-hidden="true" />{v.title}
                      </dt>
                      <dd className="mt-2 leading-relaxed text-muted">{v.text}</dd>
                    </div>
                  )
                })}
              </dl>
            </div>
          </div>
        </section>
      )}

      <section className="container-page py-20">
        {a.team?.length > 0 && (
          <>
            <h2 className="h-display mx-auto text-center text-section">{a.teamTitle}</h2>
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
