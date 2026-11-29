const rateLimit = require("express-rate-limit")
const { env } = require("../config/env")

const make = (windowMinutes, limit, message) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    // Off in tests, and in demo mode where all testers share one tunnel IP
    skip: () => env.isTest || process.env.DISABLE_RATE_LIMIT === "true",
    message: { message },
  })

module.exports = {
  apiLimiter: make(15, 600, "Too many requests, please slow down."),
  authLimiter: make(15, 20, "Too many attempts. Please try again in 15 minutes."),
  orderLimiter: make(10, 15, "Too many orders placed. Please wait a few minutes."),
  formLimiter: make(60, 10, "Too many submissions. Please try again later."),
}
