const { badRequest } = require("../utils/AppError")

/**
 * Validates req[source] with a zod schema and replaces it with the parsed value.
 * Express 5 makes req.query a getter, so parsed query values go on req.validQuery.
 */
const validate =
  (schema, source = "body") =>
  (req, res, next) => {
    const result = schema.safeParse(req[source] ?? {})
    if (!result.success) {
      const details = result.error.issues.map((i) => ({
        field: i.path.join("."),
        message: i.message,
      }))
      const first = details[0]
      return next(badRequest(first ? `${first.field ? first.field + ": " : ""}${first.message}` : "Invalid input", details))
    }
    if (source === "query") req.validQuery = result.data
    else req[source] = result.data
    next()
  }

module.exports = validate
