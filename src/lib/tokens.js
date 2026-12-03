/** Read a colour token from the stylesheet, for canvases (charts) that cannot use var(). */
export const token = (name, fallback = "currentColor") => {
  if (typeof window === "undefined") return fallback
  return getComputedStyle(document.documentElement).getPropertyValue(`--color-${name}`).trim() || fallback
}
/** The same colour with an alpha, in the colour space it was written in. */
export const tokenAlpha = (name, a) => {
  const v = token(name, "")
  return v.startsWith("oklch(") ? v.replace(/\)\s*$/, ` / ${a})`) : v
}
