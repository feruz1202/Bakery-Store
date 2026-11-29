const { env, assertEnv } = require("./src/config/env")
const { connectDB, disconnectDB } = require("./src/config/db")
const { createApp } = require("./src/app")
const { bootstrap } = require("./src/bootstrap")

async function start() {
  assertEnv()
  await connectDB(env.MONGODB_URI)
  console.log("MongoDB connected")
  await bootstrap()

  const app = createApp()
  const server = app.listen(env.PORT, () => console.log(`Farine & Co. API listening on port ${env.PORT} (${env.NODE_ENV})`))

  const shutdown = (signal) => {
    console.log(`${signal} received, shutting down gracefully...`)
    server.close(async () => {
      await disconnectDB().catch(() => {})
      process.exit(0)
    })
    setTimeout(() => process.exit(1), 10000).unref()
  }
  process.on("SIGTERM", () => shutdown("SIGTERM"))
  process.on("SIGINT", () => shutdown("SIGINT"))
}

process.on("unhandledRejection", (err) => console.error("[unhandledRejection]", err))

start().catch((err) => {
  console.error("Failed to start server:", err.message)
  process.exit(1)
})
