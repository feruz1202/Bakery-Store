/**
 * Strips keys that start with "$" or contain "." from body, query and params,
 * which blocks MongoDB operator injection like { "email": { "$ne": null } }.
 * Mutates in place because req.query is read-only in Express 5.
 */
function clean(obj, depth = 0) {
  if (!obj || typeof obj !== "object" || depth > 10) return
  for (const key of Object.keys(obj)) {
    if (key.startsWith("$") || key.includes(".") || key === "__proto__" || key === "constructor") {
      delete obj[key]
    } else {
      clean(obj[key], depth + 1)
    }
  }
}

module.exports = function sanitize(req, res, next) {
  clean(req.body)
  clean(req.query)
  clean(req.params)
  next()
}
