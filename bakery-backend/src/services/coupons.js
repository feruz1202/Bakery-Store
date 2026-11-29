const Coupon = require("../models/coupon")
const Order = require("../models/order")
const { badRequest } = require("../utils/AppError")
const { money } = require("../utils/helpers")

/**
 * Checks a coupon against a subtotal and (optionally) a customer.
 * Returns { coupon, discount } or throws a 400 with a friendly reason.
 */
async function evaluateCoupon(code, subtotal, { userId, email } = {}) {
  const normalized = String(code || "").trim().toUpperCase()
  if (!normalized) throw badRequest("Enter a coupon code")

  const coupon = await Coupon.findOne({ code: normalized })
  const now = new Date()
  if (!coupon || !coupon.isActive) throw badRequest("This coupon code is not valid")
  if (coupon.startsAt && coupon.startsAt > now) throw badRequest("This coupon is not active yet")
  if (coupon.expiresAt && coupon.expiresAt < now) throw badRequest("This coupon has expired")
  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) throw badRequest("This coupon has reached its usage limit")
  if (coupon.minOrder && subtotal < coupon.minOrder) {
    throw badRequest(`This coupon needs a minimum order of ${coupon.minOrder.toLocaleString("en-US")} so'm`)
  }

  if (coupon.perUserLimit && (userId || email)) {
    const who = userId ? { user: userId } : { "deliveryAddress.email": String(email).toLowerCase() }
    const used = await Order.countDocuments({ ...who, couponCode: coupon.code, status: { $ne: "cancelled" } })
    if (used >= coupon.perUserLimit) throw badRequest("You have already used this coupon")
  }

  let discount = coupon.type === "percent" ? (subtotal * coupon.value) / 100 : coupon.value
  if (coupon.type === "percent" && coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount)
  discount = Math.min(money(discount), subtotal)

  return { coupon, discount }
}

/** Atomically consume one use; returns false if the limit was hit in a race. */
async function consumeCoupon(couponId) {
  const res = await Coupon.updateOne(
    {
      _id: couponId,
      $or: [{ usageLimit: 0 }, { usageLimit: null }, { $expr: { $lt: ["$usedCount", "$usageLimit"] } }],
    },
    { $inc: { usedCount: 1 } }
  )
  return res.modifiedCount === 1
}

async function releaseCoupon(code) {
  if (!code) return
  await Coupon.updateOne({ code, usedCount: { $gt: 0 } }, { $inc: { usedCount: -1 } })
}

module.exports = { evaluateCoupon, consumeCoupon, releaseCoupon }
