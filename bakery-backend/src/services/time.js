// Store-local time helpers. The bakery operates in Tashkent (UTC+5, no DST).
const STORE_TZ = process.env.STORE_TIMEZONE || "Asia/Tashkent"

/** Returns { date: "YYYY-MM-DD", hour: 0-23 } in store time */
function storeNow(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: STORE_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now)
  const get = (t) => parts.find((p) => p.type === t)?.value
  return { date: `${get("year")}-${get("month")}-${get("day")}`, hour: Number(get("hour")) }
}

function addDays(isoDate, days) {
  const d = new Date(`${isoDate}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/** "9AM-12PM" -> 9 ; "12PM-3PM" -> 12 ; "3PM-6PM" -> 15 */
function slotStartHour(slot) {
  const m = /^\s*(\d{1,2})\s*(AM|PM)/i.exec(slot || "")
  if (!m) return null
  let h = Number(m[1]) % 12
  if (m[2].toUpperCase() === "PM") h += 12
  return h
}

module.exports = { STORE_TZ, storeNow, addDays, slotStartHour }
