const router = require("express").Router()
const Order = require("../models/order")
const S = require("../validation/schemas")
const validate = require("../middleware/validate")
const { protect, optionalAuth } = require("../middleware/auth")
const { orderLimiter, formLimiter } = require("../middleware/rateLimits")
const { quote, placeOrder, changeStatus } = require("../services/orders")
const { sendOrderConfirmation } = require("../services/email")
const { notFound, badRequest } = require("../utils/AppError")
const { isObjectId, paginate, pageMeta } = require("../utils/helpers")

/** Price check used by cart & checkout (also validates coupons). */
router.post("/quote", optionalAuth, validate(S.quote), async (req, res) => {
  const q = await quote(req.body, { userId: req.user?._id })
  res.json({
    lines: q.lines,
    subtotal: q.subtotal,
    discount: q.discount,
    deliveryFee: q.deliveryFee,
    totalPrice: q.totalPrice,
    coupon: q.coupon ? { code: q.coupon.code, type: q.coupon.type, value: q.coupon.value, description: q.coupon.description } : null,
    freeDeliveryThreshold: q.settings.freeDeliveryThreshold,
    minOrderAmount: q.settings.minOrderAmount,
  })
})

router.post("/", orderLimiter, optionalAuth, validate(S.placeOrder), async (req, res) => {
  const order = await placeOrder(req.body, req.user)
  sendOrderConfirmation(order)
  res.status(201).json({ order })
})

router.get("/mine", protect, async (req, res) => {
  const { page, limit, skip } = paginate(req.query, { defaultLimit: 10, maxLimit: 50 })
  const filter = { user: req.user._id }
  if (req.query.status === "active") filter.status = { $nin: ["delivered", "cancelled"] }
  else if (req.query.status && req.query.status !== "all") filter.status = String(req.query.status)
  const [items, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Order.countDocuments(filter),
  ])
  res.json({ items, meta: pageMeta(total, page, limit) })
})

const findMine = async (req) => {
  const { id } = req.params
  const query = isObjectId(id) ? { _id: id } : { orderNumber: String(id).toUpperCase() }
  // Ownership enforced in the query itself: users can only ever load their own orders
  const order = await Order.findOne({ ...query, user: req.user._id })
  if (!order) throw notFound("Order not found")
  return order
}

router.get("/mine/:id", protect, async (req, res) => {
  res.json({ order: await findMine(req) })
})

router.post("/mine/:id/cancel", protect, validate(S.cancelOrder), async (req, res) => {
  const order = await findMine(req)
  if (!["pending", "confirmed"].includes(order.status)) {
    throw badRequest("This order is already being prepared and can't be cancelled online. Please call us.")
  }
  await changeStatus(order, "cancelled", { by: req.user._id, note: req.body.reason || "Cancelled by customer" })
  res.json({ order })
})

/** Public tracking: needs order number + the phone or email used at checkout. */
router.post("/track", formLimiter, validate(S.trackOrder), async (req, res) => {
  const orderNumber = req.body.order.trim().toUpperCase()
  const contact = req.body.contact.trim().toLowerCase()
  const order = await Order.findOne({ orderNumber })
  const digits = (s) => String(s || "").replace(/\D/g, "")
  const matches =
    order &&
    (order.deliveryAddress?.email === contact ||
      (digits(contact).length >= 7 && digits(order.deliveryAddress?.phone).endsWith(digits(contact).slice(-9))))
  if (!matches) throw notFound("We couldn't find an order with those details")
  res.json({
    order: {
      orderNumber: order.orderNumber,
      status: order.status,
      statusHistory: order.statusHistory.map(({ status, at }) => ({ status, at })),
      items: order.items.map(({ name, quantity, price, image }) => ({ name, quantity, price, image })),
      totalPrice: order.totalPrice,
      deliveryMethod: order.deliveryMethod,
      deliverySlot: order.deliverySlot,
      createdAt: order.createdAt,
      firstName: order.deliveryAddress?.firstName,
    },
  })
})

module.exports = router
