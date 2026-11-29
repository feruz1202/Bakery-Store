const router = require("express").Router()
const Order = require("../models/order")
const { ORDER_STATUSES } = require("../models/order")
const Product = require("../models/product")
const Category = require("../models/category")
const Coupon = require("../models/coupon")
const Review = require("../models/review")
const User = require("../models/user")
const { Staff, Message, Subscriber } = require("../models/misc")
const S = require("../validation/schemas")
const validate = require("../middleware/validate")
const { protect, staffOnly, adminOnly } = require("../middleware/auth")
const { upload } = require("../middleware/upload")
const { changeStatus } = require("../services/orders")
const { sendOrderStatus } = require("../services/email")
const { getSettings, updateSettings } = require("../services/settings")
const { storeImage, deleteImage } = require("../services/storage")
const { STORE_TZ } = require("../services/time")
const { badRequest, notFound, conflict } = require("../utils/AppError")
const { escapeRegex, isObjectId, paginate, pageMeta, slugify } = require("../utils/helpers")
const { z } = require("zod")

router.use(protect, staffOnly)

const byId = async (Model, id, label = "Item") => {
  if (!isObjectId(id)) throw notFound(`${label} not found`)
  const doc = await Model.findById(id)
  if (!doc) throw notFound(`${label} not found`)
  return doc
}

// ═══ DASHBOARD ═══════════════════════════════════════════════════════════
router.get("/dashboard", async (req, res) => {
  const days = [7, 30, 90, 365].includes(Number(req.query.range)) ? Number(req.query.range) : 30
  const now = new Date()
  const from = new Date(now.getTime() - days * 864e5)
  const prevFrom = new Date(from.getTime() - days * 864e5)
  const notCancelled = { status: { $ne: "cancelled" } }

  const periodStats = async (start, end) => {
    const [agg] = await Order.aggregate([
      { $match: { ...notCancelled, createdAt: { $gte: start, $lt: end } } },
      { $group: { _id: null, revenue: { $sum: "$totalPrice" }, orders: { $sum: 1 } } },
    ])
    const customers = await User.countDocuments({ role: "customer", createdAt: { $gte: start, $lt: end } })
    return { revenue: agg?.revenue || 0, orders: agg?.orders || 0, aov: agg ? Math.round(agg.revenue / agg.orders) : 0, customers }
  }

  const [current, previous, series, byStatus, topProducts, lowStock, recentOrders, counts] = await Promise.all([
    periodStats(from, now),
    periodStats(prevFrom, from),
    Order.aggregate([
      { $match: { ...notCancelled, createdAt: { $gte: from } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: STORE_TZ } },
          revenue: { $sum: "$totalPrice" },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Order.aggregate([{ $match: { createdAt: { $gte: from } } }, { $group: { _id: "$status", count: { $sum: 1 } } }]),
    Order.aggregate([
      { $match: { ...notCancelled, createdAt: { $gte: from } } },
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.product",
          name: { $first: "$items.name" },
          image: { $first: "$items.image" },
          quantity: { $sum: "$items.quantity" },
          revenue: { $sum: { $multiply: ["$items.price", "$items.quantity"] } },
        },
      },
      { $sort: { quantity: -1 } },
      { $limit: 5 },
    ]),
    Product.find({ isActive: { $ne: false }, $expr: { $lte: ["$stock", { $ifNull: ["$lowStockThreshold", 5] }] } })
      .sort({ stock: 1 })
      .limit(8)
      .select("name stock image lowStockThreshold slug"),
    Order.find().sort({ createdAt: -1 }).limit(6).select("orderNumber deliveryAddress totalPrice status createdAt"),
    Promise.all([
      Order.countDocuments({ status: "pending" }),
      Message.countDocuments({ status: "new" }),
      Product.countDocuments({ isActive: { $ne: false } }),
      User.countDocuments({ role: "customer" }),
    ]),
  ])

  // Fill gaps so the chart has every day
  const filled = []
  const seriesMap = new Map(series.map((s) => [s._id, s]))
  for (let i = days - 1; i >= 0; i--) {
    const key = new Intl.DateTimeFormat("en-CA", { timeZone: STORE_TZ }).format(new Date(now.getTime() - i * 864e5))
    const s = seriesMap.get(key)
    filled.push({ date: key, revenue: s?.revenue || 0, orders: s?.orders || 0 })
  }

  const change = (a, b) => (b === 0 ? (a > 0 ? 100 : 0) : Math.round(((a - b) / b) * 100))
  res.json({
    range: days,
    kpis: {
      revenue: { value: current.revenue, change: change(current.revenue, previous.revenue) },
      orders: { value: current.orders, change: change(current.orders, previous.orders) },
      aov: { value: current.aov, change: change(current.aov, previous.aov) },
      customers: { value: current.customers, change: change(current.customers, previous.customers) },
    },
    series: filled,
    byStatus: ORDER_STATUSES.map((s) => ({ status: s, count: byStatus.find((b) => b._id === s)?.count || 0 })),
    topProducts,
    lowStock,
    recentOrders,
    counts: { pendingOrders: counts[0], newMessages: counts[1], products: counts[2], customers: counts[3] },
  })
})

// Lightweight badge counts for the sidebar (polled)
router.get("/counts", async (req, res) => {
  const [pendingOrders, newMessages, pendingReviews] = await Promise.all([
    Order.countDocuments({ status: "pending" }),
    Message.countDocuments({ status: "new" }),
    Review.countDocuments({ isApproved: false }),
  ])
  res.json({ pendingOrders, newMessages, pendingReviews })
})

// ═══ ORDERS ══════════════════════════════════════════════════════════════
const orderFilter = (query) => {
  const filter = {}
  if (query.status && query.status !== "all") filter.status = String(query.status)
  if (query.payment && query.payment !== "all") filter.paymentStatus = String(query.payment)
  if (query.from || query.to) {
    filter.createdAt = {}
    if (query.from) filter.createdAt.$gte = new Date(`${query.from}T00:00:00+05:00`)
    if (query.to) filter.createdAt.$lte = new Date(`${query.to}T23:59:59+05:00`)
  }
  if (query.date) filter["deliverySlot.date"] = String(query.date)
  if (query.q) {
    const rx = new RegExp(escapeRegex(String(query.q).trim()), "i")
    filter.$or = [
      { orderNumber: rx },
      { "deliveryAddress.firstName": rx },
      { "deliveryAddress.lastName": rx },
      { "deliveryAddress.email": rx },
      { "deliveryAddress.phone": rx },
    ]
  }
  return filter
}

router.get("/orders", async (req, res) => {
  const { page, limit, skip } = paginate(req.query, { defaultLimit: 20, maxLimit: 100 })
  const filter = orderFilter(req.query)
  const [items, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate("user", "firstName lastName email"),
    Order.countDocuments(filter),
  ])
  res.json({ items, meta: pageMeta(total, page, limit) })
})

const csvCell = (v) => {
  let s = v == null ? "" : String(v)
  // Prevent CSV/formula injection when opened in Excel
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
  return `"${s.replace(/"/g, '""')}"`
}

router.get("/orders/export", async (req, res) => {
  const orders = await Order.find(orderFilter(req.query)).sort({ createdAt: -1 }).limit(10000).lean()
  const header = ["Order", "Date", "Customer", "Email", "Phone", "Method", "Address", "Slot", "Items", "Subtotal", "Delivery", "Discount", "Total", "Status", "Payment"]
  const rows = orders.map((o) => [
    o.orderNumber || o._id,
    new Date(o.createdAt).toISOString(),
    `${o.deliveryAddress?.firstName || ""} ${o.deliveryAddress?.lastName || ""}`.trim(),
    o.deliveryAddress?.email,
    o.deliveryAddress?.phone,
    o.deliveryMethod,
    [o.deliveryAddress?.address, o.deliveryAddress?.district, o.deliveryAddress?.city].filter(Boolean).join(", "),
    `${o.deliverySlot?.date || ""} ${o.deliverySlot?.time || ""}`.trim(),
    (o.items || []).map((i) => `${i.name} x${i.quantity}`).join("; "),
    o.subtotal,
    o.deliveryFee,
    o.discount,
    o.totalPrice,
    o.status,
    o.paymentStatus,
  ])
  const csv = [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n")
  res.setHeader("Content-Type", "text/csv; charset=utf-8")
  res.setHeader("Content-Disposition", `attachment; filename="orders-${new Date().toISOString().slice(0, 10)}.csv"`)
  res.send("﻿" + csv)
})

router.get("/orders/:id", async (req, res) => {
  const order = await byId(Order, req.params.id, "Order")
  await order.populate([
    { path: "user", select: "firstName lastName email phone createdAt" },
    { path: "statusHistory.by", select: "firstName lastName role" },
  ])
  res.json({ order })
})

router.patch(
  "/orders/:id/status",
  validate(z.object({ status: z.enum(ORDER_STATUSES), note: z.string().trim().max(300).optional() })),
  async (req, res) => {
    const order = await byId(Order, req.params.id, "Order")
    await changeStatus(order, req.body.status, { by: req.user._id, note: req.body.note })
    sendOrderStatus(order)
    res.json({ order })
  }
)

router.patch(
  "/orders/:id",
  validate(
    z.object({
      paymentStatus: z.enum(["pending", "paid", "failed", "refunded"]).optional(),
      adminNotes: z.string().max(1000).optional(),
    })
  ),
  async (req, res) => {
    const order = await byId(Order, req.params.id, "Order")
    Object.assign(order, req.body)
    await order.save()
    res.json({ order })
  }
)

// ═══ PRODUCTS ════════════════════════════════════════════════════════════
router.get("/products", async (req, res) => {
  const { page, limit, skip } = paginate(req.query, { defaultLimit: 20, maxLimit: 200 })
  const filter = {}
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(String(req.query.q)), "i")
    filter.$or = [{ name: rx }, { category: rx }, { badge: rx }]
  }
  if (req.query.category && req.query.category !== "all") filter.category = String(req.query.category)
  if (req.query.status === "active") filter.isActive = { $ne: false }
  if (req.query.status === "hidden") filter.isActive = false
  if (req.query.stock === "out") filter.$and = [{ $or: [{ stock: { $lte: 0 } }, { inStock: false }] }]
  if (req.query.stock === "low") filter.$expr = { $and: [{ $gt: ["$stock", 0] }, { $lte: ["$stock", { $ifNull: ["$lowStockThreshold", 5] }] }] }
  const sort = { updatedAt: { updatedAt: -1 }, name: { name: 1 }, stock: { stock: 1 }, sold: { soldCount: -1 }, price: { price: -1 } }[req.query.sort] || { category: 1, name: 1 }
  const [items, total] = await Promise.all([
    Product.find(filter).sort({ ...sort, _id: 1 }).skip(skip).limit(limit),
    Product.countDocuments(filter),
  ])
  res.json({ items, meta: pageMeta(total, page, limit) })
})

router.get("/products/:id", async (req, res) => {
  res.json({ product: await byId(Product, req.params.id, "Product") })
})

const ensureCategory = async (slug) => {
  if (slug && !(await Category.exists({ slug }))) throw badRequest(`Category "${slug}" does not exist. Create it first.`)
}

router.post("/products", validate(S.productBody), async (req, res) => {
  await ensureCategory(req.body.category)
  const product = await Product.create(req.body)
  res.status(201).json({ product })
})

router.put("/products/:id", validate(S.productBody), async (req, res) => {
  const product = await byId(Product, req.params.id, "Product")
  await ensureCategory(req.body.category)
  product.set(req.body)
  await product.save()
  res.json({ product })
})

router.patch("/products/:id", validate(S.productPatch), async (req, res) => {
  const product = await byId(Product, req.params.id, "Product")
  if (req.body.category) await ensureCategory(req.body.category)
  product.set(req.body)
  await product.save()
  res.json({ product })
})

router.patch(
  "/products/:id/stock",
  validate(z.object({ adjust: z.coerce.number().int().min(-10000).max(10000) })),
  async (req, res) => {
    const product = await Product.findOneAndUpdate(
      { _id: req.params.id, stock: { $gte: -req.body.adjust } },
      { $inc: { stock: req.body.adjust } },
      { returnDocument: "after" }
    )
    if (!product) throw badRequest("Stock cannot go below zero")
    res.json({ product })
  }
)

router.delete("/products/:id", adminOnly, async (req, res) => {
  const product = await byId(Product, req.params.id, "Product")
  const hasOrders = await Order.exists({ "items.product": product._id })
  if (hasOrders && req.query.force !== "true") {
    // Keep history intact: hide instead of deleting
    product.isActive = false
    await product.save()
    return res.json({ message: "Product has past orders, so it was hidden from the shop instead of deleted.", hidden: true })
  }
  await product.deleteOne()
  await Review.deleteMany({ product: product._id })
  res.json({ message: "Product deleted" })
})

// ═══ CATEGORIES ══════════════════════════════════════════════════════════
router.get("/categories", async (req, res) => {
  const [cats, counts] = await Promise.all([
    Category.find().sort({ sortOrder: 1, name: 1 }).lean(),
    Product.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }]),
  ])
  res.json({ items: cats.map((c) => ({ ...c, productCount: counts.find((x) => x._id === c.slug)?.count || 0 })) })
})

router.post("/categories", adminOnly, validate(S.categoryBody), async (req, res) => {
  const item = await Category.create({ ...req.body, slug: slugify(req.body.slug || req.body.name) })
  res.status(201).json({ item })
})

router.put("/categories/:id", adminOnly, validate(S.categoryBody), async (req, res) => {
  const cat = await byId(Category, req.params.id, "Category")
  const newSlug = slugify(req.body.slug || cat.slug)
  if (newSlug !== cat.slug) {
    if (await Category.exists({ slug: newSlug })) throw conflict("A category with that slug already exists")
    await Product.updateMany({ category: cat.slug }, { category: newSlug })
  }
  cat.set({ ...req.body, slug: newSlug })
  await cat.save()
  res.json({ item: cat })
})

router.delete("/categories/:id", adminOnly, async (req, res) => {
  const cat = await byId(Category, req.params.id, "Category")
  const n = await Product.countDocuments({ category: cat.slug })
  if (n) throw badRequest(`Move or delete the ${n} product(s) in this category first`)
  await cat.deleteOne()
  res.json({ message: "Category deleted" })
})

// ═══ COUPONS ═════════════════════════════════════════════════════════════
router.get("/coupons", async (req, res) => {
  res.json({ items: await Coupon.find().sort({ createdAt: -1 }) })
})
router.post("/coupons", adminOnly, validate(S.couponBody), async (req, res) => {
  res.status(201).json({ item: await Coupon.create(req.body) })
})
router.put("/coupons/:id", adminOnly, validate(S.couponBody), async (req, res) => {
  const c = await byId(Coupon, req.params.id, "Coupon")
  c.set(req.body)
  await c.save()
  res.json({ item: c })
})
router.delete("/coupons/:id", adminOnly, async (req, res) => {
  const c = await byId(Coupon, req.params.id, "Coupon")
  await c.deleteOne()
  res.json({ message: "Coupon deleted" })
})

// ═══ CUSTOMERS ═══════════════════════════════════════════════════════════
router.get("/customers", async (req, res) => {
  const { page, limit, skip } = paginate(req.query, { defaultLimit: 20, maxLimit: 100 })
  const match = {}
  if (req.query.role && req.query.role !== "all") match.role = String(req.query.role)
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(String(req.query.q)), "i")
    match.$or = [{ firstName: rx }, { lastName: rx }, { email: rx }, { phone: rx }]
  }
  const [items, total] = await Promise.all([
    User.aggregate([
      { $match: match },
      { $sort: { createdAt: -1 } },
      { $skip: skip },
      { $limit: limit },
      {
        $lookup: {
          from: "orders",
          let: { uid: "$_id" },
          pipeline: [
            { $match: { $expr: { $eq: ["$user", "$$uid"] }, status: { $ne: "cancelled" } } },
            { $group: { _id: null, count: { $sum: 1 }, spent: { $sum: "$totalPrice" }, last: { $max: "$createdAt" } } },
          ],
          as: "stats",
        },
      },
      {
        $project: {
          firstName: 1, lastName: 1, email: 1, phone: 1, role: 1, isActive: 1, createdAt: 1, lastLoginAt: 1,
          orderCount: { $ifNull: [{ $first: "$stats.count" }, 0] },
          totalSpent: { $ifNull: [{ $first: "$stats.spent" }, 0] },
          lastOrderAt: { $first: "$stats.last" },
        },
      },
    ]),
    User.countDocuments(match),
  ])
  res.json({ items, meta: pageMeta(total, page, limit) })
})

router.get("/customers/:id", async (req, res) => {
  const user = await byId(User, req.params.id, "Customer")
  const orders = await Order.find({ user: user._id }).sort({ createdAt: -1 }).limit(50)
  res.json({ customer: user.toPublic(), isActive: user.isActive, lastLoginAt: user.lastLoginAt, orders })
})

router.patch(
  "/customers/:id",
  adminOnly,
  validate(z.object({ isActive: z.boolean().optional(), role: z.enum(["customer", "staff", "admin"]).optional() })),
  async (req, res) => {
    const user = await byId(User, req.params.id, "Customer")
    if (String(user._id) === String(req.user._id)) throw badRequest("You can't change your own role or status")
    if (req.body.role && user.role === "admin" && req.body.role !== "admin") {
      const admins = await User.countDocuments({ role: "admin", isActive: true })
      if (admins <= 1) throw badRequest("There must be at least one admin")
    }
    user.set(req.body)
    if (req.body.isActive === false || req.body.role) user.tokenVersion += 1 // force re-login
    await user.save()
    res.json({ customer: user.toPublic(), isActive: user.isActive })
  }
)

// ═══ REVIEWS ═════════════════════════════════════════════════════════════
router.get("/reviews", async (req, res) => {
  const { page, limit, skip } = paginate(req.query, { defaultLimit: 20 })
  const filter = {}
  if (req.query.status === "hidden") filter.isApproved = false
  if (req.query.status === "visible") filter.isApproved = true
  const [items, total] = await Promise.all([
    Review.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate("product", "name slug image").populate("user", "email"),
    Review.countDocuments(filter),
  ])
  res.json({ items, meta: pageMeta(total, page, limit) })
})
router.patch("/reviews/:id", validate(z.object({ isApproved: z.boolean() })), async (req, res) => {
  const r = await byId(Review, req.params.id, "Review")
  r.isApproved = req.body.isApproved
  await r.save()
  await Review.refreshProductRating(r.product)
  res.json({ item: r })
})
router.delete("/reviews/:id", async (req, res) => {
  const r = await byId(Review, req.params.id, "Review")
  await r.deleteOne()
  await Review.refreshProductRating(r.product)
  res.json({ message: "Review deleted" })
})

// ═══ STAFF ═══════════════════════════════════════════════════════════════
router.get("/staff", async (req, res) => res.json({ items: await Staff.find().sort({ createdAt: -1 }) }))
router.post("/staff", adminOnly, validate(S.staffBody), async (req, res) => {
  res.status(201).json({ item: await Staff.create(req.body) })
})
router.put("/staff/:id", adminOnly, validate(S.staffBody), async (req, res) => {
  const m = await byId(Staff, req.params.id, "Staff member")
  m.set(req.body)
  await m.save()
  res.json({ item: m })
})
router.delete("/staff/:id", adminOnly, async (req, res) => {
  const m = await byId(Staff, req.params.id, "Staff member")
  await m.deleteOne()
  res.json({ message: "Staff member removed" })
})

// ═══ MESSAGES & SUBSCRIBERS ══════════════════════════════════════════════
router.get("/messages", async (req, res) => {
  const { page, limit, skip } = paginate(req.query, { defaultLimit: 20 })
  const filter = req.query.status && req.query.status !== "all" ? { status: String(req.query.status) } : { status: { $ne: "archived" } }
  const [items, total] = await Promise.all([
    Message.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Message.countDocuments(filter),
  ])
  res.json({ items, meta: pageMeta(total, page, limit) })
})
router.patch("/messages/:id", validate(z.object({ status: z.enum(["new", "read", "archived"]) })), async (req, res) => {
  const m = await byId(Message, req.params.id, "Message")
  m.status = req.body.status
  await m.save()
  res.json({ item: m })
})
router.delete("/messages/:id", adminOnly, async (req, res) => {
  const m = await byId(Message, req.params.id, "Message")
  await m.deleteOne()
  res.json({ message: "Message deleted" })
})

router.get("/subscribers", async (req, res) => {
  const items = await Subscriber.find({ isActive: true }).sort({ createdAt: -1 }).limit(5000)
  if (req.query.format === "csv") {
    res.setHeader("Content-Type", "text/csv; charset=utf-8")
    res.setHeader("Content-Disposition", 'attachment; filename="subscribers.csv"')
    return res.send(["email,subscribed_at", ...items.map((s) => `${csvCell(s.email)},${s.createdAt.toISOString()}`)].join("\r\n"))
  }
  res.json({ items, total: items.length })
})

// ═══ SETTINGS ════════════════════════════════════════════════════════════
router.get("/settings", async (req, res) => res.json({ settings: await getSettings({ fresh: true }) }))
router.put("/settings", adminOnly, validate(S.settingsBody), async (req, res) => {
  res.json({ settings: await updateSettings(req.body) })
})

// ═══ UPLOADS ═════════════════════════════════════════════════════════════
router.post("/upload", upload.single("image"), async (req, res) => {
  if (!req.file) throw badRequest("No image provided")
  res.status(201).json(await storeImage(req.file, req))
})
router.delete("/upload", validate(z.object({ public_id: z.string().min(1).max(300) })), async (req, res) => {
  await deleteImage(req.body.public_id)
  res.json({ message: "Image deleted" })
})

module.exports = router
