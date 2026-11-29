const crypto = require("crypto")
const Product = require("../models/product")
const Order = require("../models/order")
const { STATUS_FLOW } = require("../models/order")
const { getSettings } = require("./settings")
const { evaluateCoupon, consumeCoupon, releaseCoupon } = require("./coupons")
const { storeNow, addDays, slotStartHour } = require("./time")
const { badRequest, conflict } = require("../utils/AppError")
const { money } = require("../utils/helpers")

const MAX_QTY_PER_ITEM = 50

/** Merge duplicate lines and load trusted product data from the DB. */
async function buildLines(rawItems) {
  const qtyById = new Map()
  for (const it of rawItems) {
    const id = String(it.product)
    qtyById.set(id, (qtyById.get(id) || 0) + Number(it.quantity))
  }
  const products = await Product.find({ _id: { $in: [...qtyById.keys()] } })
  const byId = new Map(products.map((p) => [String(p._id), p]))

  const lines = []
  for (const [id, quantity] of qtyById) {
    const p = byId.get(id)
    if (!p || p.isActive === false) throw badRequest("One of the items in your cart is no longer available. Please refresh your cart.")
    if (!p.inStock || p.stock <= 0) throw conflict(`${p.name} is sold out`)
    if (quantity > MAX_QTY_PER_ITEM) throw badRequest(`You can order at most ${MAX_QTY_PER_ITEM} of ${p.name}`)
    if (quantity > p.stock) throw conflict(`Only ${p.stock} × ${p.name} left in stock`)
    lines.push({ product: p._id, name: p.name, price: money(p.price), quantity, image: p.image })
  }
  return lines
}

/** Validates the delivery date/slot against store settings and the clock. */
function checkSlot(settings, slot, now = new Date()) {
  const { date, time } = slot || {}
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "")) throw badRequest("Please choose a delivery date")
  if (!settings.deliverySlots.includes(time)) throw badRequest("Please choose a valid delivery time")

  const today = storeNow(now)
  const last = addDays(today.date, settings.maxDaysAhead)
  if (date < today.date) throw badRequest("Delivery date cannot be in the past")
  if (date > last) throw badRequest(`We take orders up to ${settings.maxDaysAhead} days ahead`)
  if (date === today.date) {
    if (today.hour >= settings.sameDayCutoffHour) throw badRequest("Same-day orders are closed for today. Please pick tomorrow or later.")
    const start = slotStartHour(time)
    if (start !== null && start <= today.hour) throw badRequest("That time slot has already started. Please pick a later one.")
  }
}

/** Quote = everything the checkout page shows, computed on the server. */
async function quote({ items, couponCode, deliveryMethod = "delivery" }, who = {}) {
  const settings = await getSettings()
  const lines = await buildLines(items)
  const subtotal = lines.reduce((s, l) => s + l.price * l.quantity, 0)

  let discount = 0
  let coupon = null
  if (couponCode) {
    const res = await evaluateCoupon(couponCode, subtotal, who)
    discount = res.discount
    coupon = res.coupon
  }

  const pickup = deliveryMethod === "pickup"
  const deliveryFee = pickup || subtotal >= settings.freeDeliveryThreshold ? 0 : money(settings.deliveryFee)
  const totalPrice = Math.max(0, subtotal - discount + deliveryFee)

  return { settings, lines, subtotal, discount, coupon, deliveryFee, totalPrice }
}

const newOrderNumber = () => {
  const d = new Date()
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`
  return `FC-${ymd}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`
}

async function releaseStock(lines) {
  await Promise.all(
    lines.map((l) => Product.updateOne({ _id: l.product }, { $inc: { stock: l.quantity, soldCount: -l.quantity } }))
  )
}

/**
 * Places an order. Prices, fees and discounts come from the database, never the client.
 * Stock is reserved with conditional updates so two customers can't buy the last loaf.
 */
async function placeOrder(input, user) {
  const who = { userId: user?._id, email: input.contact.email }
  const q = await quote(input, who)
  const { settings, lines } = q

  if (!settings.acceptingOrders) throw badRequest("We're not taking new orders right now. Please check back soon.")
  if (input.deliveryMethod === "pickup" && !settings.pickupEnabled) throw badRequest("Pickup is currently unavailable")
  if (settings.minOrderAmount && q.subtotal < settings.minOrderAmount) {
    throw badRequest(`Minimum order is ${settings.minOrderAmount.toLocaleString("en-US")} so'm`)
  }
  checkSlot(settings, input.deliverySlot)
  if (input.deliveryMethod !== "pickup" && (!input.address?.address || !input.address?.city)) {
    throw badRequest("Please enter your delivery address")
  }

  // 1) Reserve stock
  const reserved = []
  try {
    for (const l of lines) {
      const res = await Product.updateOne(
        { _id: l.product, inStock: true, stock: { $gte: l.quantity } },
        { $inc: { stock: -l.quantity, soldCount: l.quantity } }
      )
      if (res.modifiedCount !== 1) throw conflict(`Sorry — ${l.name} just sold out. Please update your cart.`)
      reserved.push(l)
    }

    // 2) Consume coupon (race-safe)
    if (q.coupon && !(await consumeCoupon(q.coupon._id))) {
      throw badRequest("This coupon has just reached its usage limit")
    }
  } catch (err) {
    await releaseStock(reserved)
    throw err
  }

  // 3) Create the order
  const doc = {
    user: user?._id,
    items: lines,
    subtotal: q.subtotal,
    deliveryFee: q.deliveryFee,
    discount: q.discount,
    couponCode: q.coupon?.code,
    totalPrice: q.totalPrice,
    deliveryMethod: input.deliveryMethod,
    deliveryAddress: {
      firstName: input.contact.firstName,
      lastName: input.contact.lastName,
      email: input.contact.email.toLowerCase(),
      phone: input.contact.phone,
      address: input.deliveryMethod === "pickup" ? settings.address : input.address?.address,
      city: input.deliveryMethod === "pickup" ? "Pickup" : input.address?.city,
      district: input.address?.district,
      notes: input.notes,
    },
    deliverySlot: input.deliverySlot,
    paymentMethod: input.paymentMethod,
    statusHistory: [{ status: "pending", note: "Order placed", at: new Date() }],
  }

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      return await Order.create({ ...doc, orderNumber: newOrderNumber() })
    } catch (err) {
      if (err.code === 11000 && attempt < 4) continue
      await releaseStock(lines)
      if (q.coupon) await releaseCoupon(q.coupon.code)
      throw err
    }
  }
}

/** Moves an order to a new status, enforcing the allowed flow. */
async function changeStatus(order, status, { by, note } = {}) {
  if (order.status === status) return order
  const allowed = STATUS_FLOW[order.status] || []
  if (!allowed.includes(status)) {
    throw badRequest(`Cannot change an order from "${order.status}" to "${status}"`)
  }
  order.status = status
  order.statusHistory.push({ status, note, by, at: new Date() })
  if (status === "cancelled") {
    order.cancelReason = note || order.cancelReason
    if (!order.stockRestored) {
      await releaseStock(order.items.filter((i) => i.product))
      order.stockRestored = true
    }
    if (order.couponCode) await releaseCoupon(order.couponCode)
  }
  if (status === "delivered" && order.paymentStatus === "pending") order.paymentStatus = "paid"
  await order.save()
  return order
}

module.exports = { quote, placeOrder, changeStatus, checkSlot, buildLines }
