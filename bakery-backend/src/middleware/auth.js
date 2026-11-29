const jwt = require("jsonwebtoken")
const User = require("../models/user")
const { env } = require("../config/env")
const { unauthorized, forbidden } = require("../utils/AppError")

const signToken = (user) =>
  jwt.sign({ sub: String(user._id), v: user.tokenVersion || 0, role: user.role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  })

const readToken = (req) => {
  const h = req.headers.authorization
  if (h && h.startsWith("Bearer ")) return h.slice(7).trim()
  return null
}

async function resolveUser(token) {
  let payload
  try {
    payload = jwt.verify(token, env.JWT_SECRET)
  } catch {
    return null
  }
  // Tokens from the old system used { id }
  const id = payload.sub || payload.id
  if (!id) return null
  const user = await User.findById(id)
  if (!user || !user.isActive) return null
  if ((payload.v || 0) !== (user.tokenVersion || 0)) return null
  return user
}

/** Requires a valid login. Sets req.user (mongoose doc). */
const protect = async (req, res, next) => {
  const token = readToken(req)
  if (!token) return next(unauthorized())
  const user = await resolveUser(token)
  if (!user) return next(unauthorized("Your session has expired. Please log in again."))
  req.user = user
  next()
}

/** Sets req.user if a valid token is present, but never fails. */
const optionalAuth = async (req, res, next) => {
  const token = readToken(req)
  if (token) req.user = (await resolveUser(token)) || undefined
  next()
}

/** Role gate — use after protect. */
const requireRole =
  (...roles) =>
  (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) return next(forbidden())
    next()
  }

const staffOnly = requireRole("staff", "admin")
const adminOnly = requireRole("admin")

module.exports = { signToken, protect, optionalAuth, requireRole, staffOnly, adminOnly }
