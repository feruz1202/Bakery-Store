const router = require("express").Router()
const crypto = require("crypto")
const User = require("../models/user")
const Product = require("../models/product")
const S = require("../validation/schemas")
const validate = require("../middleware/validate")
const { protect, signToken } = require("../middleware/auth")
const { authLimiter } = require("../middleware/rateLimits")
const { badRequest, unauthorized, notFound } = require("../utils/AppError")
const { isObjectId } = require("../utils/helpers")
const { sendPasswordReset } = require("../services/email")
const { env } = require("../config/env")

const hashToken = (t) => crypto.createHash("sha256").update(t).digest("hex")
const session = (user) => ({ token: signToken(user), user: user.toPublic() })

router.post("/register", authLimiter, validate(S.register), async (req, res) => {
  const { firstName, lastName, email, password, phone } = req.body
  if (await User.exists({ email })) throw badRequest("An account with this email already exists")
  const user = new User({ firstName, lastName, email, phone })
  await user.setPassword(password)
  user.lastLoginAt = new Date()
  await user.save()
  res.status(201).json(session(user))
})

router.post("/login", authLimiter, validate(S.login), async (req, res) => {
  const { email, password } = req.body
  const user = await User.findOne({ email }).select("+password")
  // Same message for unknown email and wrong password (no account enumeration)
  if (!user || !(await user.checkPassword(password))) throw unauthorized("Incorrect email or password")
  if (!user.isActive) throw unauthorized("This account has been disabled. Please contact us.")
  user.lastLoginAt = new Date()
  await user.save()
  res.json(session(user))
})

router.get("/me", protect, (req, res) => res.json({ user: req.user.toPublic() }))

router.patch("/me", protect, validate(S.updateMe), async (req, res) => {
  Object.assign(req.user, req.body)
  await req.user.save()
  res.json({ user: req.user.toPublic() })
})

router.post("/change-password", protect, authLimiter, validate(S.changePassword), async (req, res) => {
  const user = await User.findById(req.user._id).select("+password")
  if (!(await user.checkPassword(req.body.currentPassword))) throw badRequest("Your current password is incorrect")
  await user.setPassword(req.body.newPassword)
  user.tokenVersion += 1 // signs out other devices
  await user.save()
  res.json({ ...session(user), message: "Password updated" })
})

router.post("/logout-all", protect, async (req, res) => {
  req.user.tokenVersion += 1
  await req.user.save()
  res.json({ message: "Signed out from all devices" })
})

router.post("/forgot-password", authLimiter, validate(S.forgotPassword), async (req, res) => {
  const user = await User.findOne({ email: req.body.email, isActive: true })
  if (user) {
    const raw = crypto.randomBytes(32).toString("hex")
    user.passwordResetToken = hashToken(raw)
    user.passwordResetExpires = new Date(Date.now() + 30 * 60 * 1000)
    await user.save()
    await sendPasswordReset(user, `${env.PUBLIC_CLIENT_URL}/reset-password/${raw}`)
  }
  // Always the same answer so this can't be used to discover accounts
  res.json({ message: "If that email is registered, a reset link is on its way." })
})

router.post("/reset-password", authLimiter, validate(S.resetPassword), async (req, res) => {
  const user = await User.findOne({
    passwordResetToken: hashToken(req.body.token),
    passwordResetExpires: { $gt: new Date() },
  }).select("+passwordResetToken +passwordResetExpires")
  if (!user) throw badRequest("This reset link is invalid or has expired. Please request a new one.")
  await user.setPassword(req.body.password)
  user.passwordResetToken = undefined
  user.passwordResetExpires = undefined
  user.tokenVersion += 1
  await user.save()
  res.json({ ...session(user), message: "Password reset. You're now signed in." })
})

// ── Saved addresses ───────────────────────────────────
router.post("/me/addresses", protect, validate(S.address), async (req, res) => {
  if (req.user.addresses.length >= 10) throw badRequest("You can save up to 10 addresses")
  const makeDefault = req.body.isDefault || req.user.addresses.length === 0
  if (makeDefault) req.user.addresses.forEach((a) => (a.isDefault = false))
  req.user.addresses.push({ ...req.body, isDefault: makeDefault })
  await req.user.save()
  res.status(201).json({ user: req.user.toPublic() })
})

router.put("/me/addresses/:id", protect, validate(S.address), async (req, res) => {
  const addr = req.user.addresses.id(req.params.id)
  if (!addr) throw notFound("Address not found")
  if (req.body.isDefault) req.user.addresses.forEach((a) => (a.isDefault = false))
  Object.assign(addr, req.body)
  await req.user.save()
  res.json({ user: req.user.toPublic() })
})

router.delete("/me/addresses/:id", protect, async (req, res) => {
  const addr = req.user.addresses.id(req.params.id)
  if (!addr) throw notFound("Address not found")
  const wasDefault = addr.isDefault
  addr.deleteOne()
  if (wasDefault && req.user.addresses[0]) req.user.addresses[0].isDefault = true
  await req.user.save()
  res.json({ user: req.user.toPublic() })
})

// ── Wishlist ──────────────────────────────────────────
router.get("/me/wishlist", protect, async (req, res) => {
  const items = await Product.find({ _id: { $in: req.user.wishlist }, isActive: { $ne: false } })
  res.json({ items })
})

router.post("/me/wishlist/:productId", protect, async (req, res) => {
  const { productId } = req.params
  if (!isObjectId(productId) || !(await Product.exists({ _id: productId }))) throw notFound("Product not found")
  const has = req.user.wishlist.some((id) => String(id) === productId)
  if (has) req.user.wishlist.pull(productId)
  else req.user.wishlist.addToSet(productId)
  await req.user.save()
  res.json({ wishlist: req.user.wishlist, added: !has })
})

module.exports = router
