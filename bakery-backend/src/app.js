const express = require("express")
const cors = require("cors")
const helmet = require("helmet")
const compression = require("compression")
const morgan = require("morgan")
const mongoose = require("mongoose")
const { env } = require("./config/env")
const sanitize = require("./middleware/sanitize")
const { apiLimiter } = require("./middleware/rateLimits")
const { notFoundHandler, errorHandler } = require("./middleware/error")
const { UPLOAD_DIR } = require("./services/storage")

function createApp() {
  const app = express()

  // Render / Vercel / Nginx sit in front of us: trust the first proxy for correct client IPs
  app.set("trust proxy", 1)
  app.disable("x-powered-by")

  app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }))
  app.use(
    cors({
      origin(origin, cb) {
        // Allow same-origin / server-to-server (no Origin header) and listed frontends.
        // Vercel preview deployments (*.vercel.app for this project) are allowed too.
        if (
          !origin ||
          env.CLIENT_URLS.includes(origin) ||
          /^https:\/\/bakery-store[a-z0-9-]*\.vercel\.app$/.test(origin)
        ) {
          return cb(null, true)
        }
        cb(null, false)
      },
      credentials: true,
    })
  )
  app.use(compression())
  app.use(express.json({ limit: "100kb" }))
  app.use(express.urlencoded({ extended: false, limit: "100kb" }))
  app.use(sanitize)
  if (!env.isTest) app.use(morgan(env.isProd ? "combined" : "dev"))

  app.use("/uploads", express.static(UPLOAD_DIR, { maxAge: "30d", immutable: true }))

  app.get("/", (req, res) => res.json({ message: "Farine & Co. API is running!", docs: "/api/health" }))
  app.get("/api/health", (req, res) => {
    const db = mongoose.connection.readyState === 1 ? "up" : "down"
    res.status(db === "up" ? 200 : 503).json({ status: db === "up" ? "ok" : "degraded", db, uptime: Math.round(process.uptime()) })
  })

  app.use("/api", apiLimiter)
  app.use("/api/auth", require("./routes/auth"))
  app.use("/api", require("./routes/catalog"))
  app.use("/api/orders", require("./routes/orders"))
  app.use("/api", require("./routes/public"))
  app.use("/api/admin", require("./routes/admin"))

  app.use(notFoundHandler)
  app.use(errorHandler)
  return app
}

module.exports = { createApp }
