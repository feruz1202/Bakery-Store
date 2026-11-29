// Public catalog: products, categories, reviews, store settings
const router = require("express").Router()
const mongoose = require("mongoose")
const Product = require("../models/product")
const Category = require("../models/category")
const Review = require("../models/review")
const Order = require("../models/order")
const S = require("../validation/schemas")
const validate = require("../middleware/validate")
const { protect } = require("../middleware/auth")
const { notFound, badRequest } = require("../utils/AppError")
const { escapeRegex, isObjectId, paginate, pageMeta } = require("../utils/helpers")
const { getSettings } = require("../services/settings")
const { storeNow, addDays } = require("../services/time")

const SORTS = {
  newest: { createdAt: -1 },
  "price-asc": { price: 1 },
  "price-desc": { price: -1 },
  name: { name: 1 },
  popular: { soldCount: -1, ratingAvg: -1 },
  rating: { ratingAvg: -1, ratingCount: -1 },
}

router.get("/products", validate(S.productQuery, "query"), async (req, res) => {
  const q = req.validQuery
  const filter = { isActive: { $ne: false } }
  if (q.category && q.category !== "all") filter.category = q.category.toLowerCase()
  if (q.ids) filter._id = { $in: q.ids.split(",").filter(isObjectId).slice(0, 60) }
  if (q.q) {
    const rx = new RegExp(escapeRegex(q.q), "i")
    filter.$or = [{ name: rx }, { description: rx }, { ingredients: rx }]
  }
  if (q.minPrice != null || q.maxPrice != null) {
    filter.price = {}
    if (q.minPrice != null) filter.price.$gte = q.minPrice
    if (q.maxPrice != null && q.maxPrice > 0) filter.price.$lte = q.maxPrice
  }
  if (q.inStock) Object.assign(filter, { inStock: true, stock: { $gt: 0 } })
  if (q.featured) filter.isFeatured = true
  for (const d of (q.dietary || "").split(",")) {
    if (["vegan", "glutenFree", "nutFree"].includes(d)) filter[`dietary.${d}`] = true
  }

  const { page, limit, skip } = paginate(q, { defaultLimit: 12, maxLimit: 60 })
  const sort = { ...(SORTS[q.sort] || { isFeatured: -1, createdAt: -1 }), _id: 1 }
  const [items, total, priceRange] = await Promise.all([
    Product.find(filter).sort(sort).skip(skip).limit(limit),
    Product.countDocuments(filter),
    Product.aggregate([
      { $match: { isActive: { $ne: false } } },
      { $group: { _id: null, min: { $min: "$price" }, max: { $max: "$price" } } },
    ]),
  ])
  res.json({ items, meta: { ...pageMeta(total, page, limit), priceRange: priceRange[0] || { min: 0, max: 0 } } })
})

router.get("/products/:idOrSlug", async (req, res) => {
  const { idOrSlug } = req.params
  const product = await Product.findOne(isObjectId(idOrSlug) ? { _id: idOrSlug } : { slug: idOrSlug })
  if (!product || product.isActive === false) throw notFound("Product not found")
  const related = await Product.find({
    _id: { $ne: product._id },
    category: product.category,
    isActive: { $ne: false },
  })
    .sort({ soldCount: -1 })
    .limit(4)
  res.json({ product, related })
})

// ── Reviews ───────────────────────────────────────────
router.get("/products/:id/reviews", async (req, res) => {
  if (!isObjectId(req.params.id)) throw notFound("Product not found")
  const { page, limit, skip } = paginate(req.query, { defaultLimit: 10, maxLimit: 50 })
  const filter = { product: req.params.id, isApproved: true }
  const [items, total, dist] = await Promise.all([
    Review.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).select("-user"),
    Review.countDocuments(filter),
    Review.aggregate([
      { $match: { product: new mongoose.Types.ObjectId(req.params.id), isApproved: true } },
      { $group: { _id: "$rating", count: { $sum: 1 } } },
    ]),
  ])
  const distribution = [5, 4, 3, 2, 1].map((r) => ({ rating: r, count: dist.find((d) => d._id === r)?.count || 0 }))
  res.json({ items, meta: pageMeta(total, page, limit), distribution })
})

router.get("/products/:id/reviews/mine", protect, async (req, res) => {
  if (!isObjectId(req.params.id)) throw notFound("Product not found")
  const review = await Review.findOne({ product: req.params.id, user: req.user._id })
  const purchased = await Order.exists({ user: req.user._id, status: "delivered", "items.product": req.params.id })
  res.json({ review, canReview: true, verifiedPurchase: Boolean(purchased) })
})

router.post("/products/:id/reviews", protect, validate(S.review), async (req, res) => {
  const { id } = req.params
  if (!isObjectId(id) || !(await Product.exists({ _id: id }))) throw notFound("Product not found")
  const verifiedPurchase = Boolean(
    await Order.exists({ user: req.user._id, status: "delivered", "items.product": id })
  )
  const review = await Review.findOneAndUpdate(
    { product: id, user: req.user._id },
    {
      rating: req.body.rating,
      comment: req.body.comment,
      name: `${req.user.firstName} ${req.user.lastName.charAt(0)}.`,
      verifiedPurchase,
    },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true, runValidators: true }
  )
  await Review.refreshProductRating(id)
  res.status(201).json({ review })
})

router.delete("/products/:id/reviews/mine", protect, async (req, res) => {
  if (!isObjectId(req.params.id)) throw badRequest("Invalid id")
  await Review.deleteOne({ product: req.params.id, user: req.user._id })
  await Review.refreshProductRating(req.params.id)
  res.json({ message: "Review removed" })
})

// ── Categories ────────────────────────────────────────
router.get("/categories", async (req, res) => {
  const [cats, counts] = await Promise.all([
    Category.find({ isActive: true }).sort({ sortOrder: 1, name: 1 }).lean(),
    Product.aggregate([{ $match: { isActive: { $ne: false } } }, { $group: { _id: "$category", count: { $sum: 1 } } }]),
  ])
  res.json({
    items: cats.map((c) => ({ ...c, productCount: counts.find((x) => x._id === c.slug)?.count || 0 })),
  })
})

// ── Public store settings ─────────────────────────────
router.get("/settings", async (req, res) => {
  const s = await getSettings()
  const now = storeNow()
  const dates = []
  const startOffset = now.hour >= s.sameDayCutoffHour ? 1 : 0
  for (let i = startOffset; i <= s.maxDaysAhead; i++) dates.push(addDays(now.date, i))
  res.json({
    storeName: s.storeName,
    phone: s.phone,
    email: s.email,
    address: s.address,
    openingHours: s.openingHours,
    deliveryFee: s.deliveryFee,
    freeDeliveryThreshold: s.freeDeliveryThreshold,
    minOrderAmount: s.minOrderAmount,
    deliverySlots: s.deliverySlots,
    sameDayCutoffHour: s.sameDayCutoffHour,
    pickupEnabled: s.pickupEnabled,
    acceptingOrders: s.acceptingOrders,
    announcement: s.announcement,
    storeToday: now.date,
    storeHour: now.hour,
    availableDates: dates,
  })
})

module.exports = router
