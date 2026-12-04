// Heading split into letters that pop in one after another, as in the 8B template's motion kit.
// The letters are hidden from screen readers; the whole text is read once.
/** Heading whose letters pop in one after another (data-8b-motion="pop"). */
export default function Pop({ as: Tag = "h2", text, className, ...rest }) {
  let i = 0
  const words = String(text || "").split(/(\s+)/)
  return (
    <Tag className={className} data-8b-motion="pop" {...rest}>
      {words.map((w, wi) =>
        /^\s+$/.test(w) || !w ? (
          w
        ) : (
          <span key={wi} className="w" aria-hidden="true">
            {[...w].map((ch, ci) => (
              <span key={ci} className="c" style={{ "--i": i++ }}>{ch}</span>
            ))}
          </span>
        )
      )}
      <span className="sr-only">{text}</span>
    </Tag>
  )
}
