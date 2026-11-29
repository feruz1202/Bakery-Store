const { env } = require("../config/env")

const notFoundHandler = (req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` })
}

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let status = err.status || err.statusCode || 500
  let message = err.message || "Something went wrong"
  let details = err.details

  if (err.name === "CastError") {
    status = 400
    message = `Invalid ${err.path}`
  } else if (err.name === "ValidationError") {
    status = 400
    details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }))
    message = details[0]?.message || "Validation failed"
  } else if (err.code === 11000) {
    status = 409
    const field = Object.keys(err.keyValue || {})[0] || "value"
    message = `That ${field} is already in use`
  } else if (err.type === "entity.too.large") {
    status = 413
    message = "Request is too large"
  } else if (err.type === "entity.parse.failed") {
    status = 400
    message = "Malformed JSON body"
  } else if (err.name === "MulterError") {
    status = 400
    message = err.code === "LIMIT_FILE_SIZE" ? "Image must be 5 MB or smaller" : err.message
  }

  if (status >= 500) {
    console.error(`[error] ${req.method} ${req.originalUrl}`, err)
    if (env.isProd) message = "Something went wrong. Please try again."
  }

  res.status(status).json({ message, ...(details ? { details } : {}) })
}

module.exports = { notFoundHandler, errorHandler }
