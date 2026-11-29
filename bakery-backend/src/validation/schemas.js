const { z } = require("zod")
const mongoose = require("mongoose")

const objectId = z.string().refine((v) => mongoose.isValidObjectId(v) && v.length === 24, "Invalid id")
const str = (max = 200) => z.string().trim().max(max)
const optStr = (max = 200) => z.string().trim().max(max).optional().or(z.literal("").transform(() => undefined))
const email = z.string().trim().toLowerCase().email("Please enter a valid email").max(120)
const phone = z
  .string()
  .trim()
  .regex(/^\+?[0-9\s\-()]{7,20}$/, "Please enter a valid phone number")
const password = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128)
  .regex(/[A-Za-z]/, "Password must contain a letter")
  .regex(/[0-9]/, "Password must contain a number")
const bool = z.union([z.boolean(), z.enum(["true", "false"]).transform((v) => v === "true")])
const num = z.coerce.number()

// ── Auth ───────────────────────────────────────────────
const register = z.object({
  firstName: str(60).min(1, "First name is required"),
  lastName: str(60).min(1, "Last name is required"),
  email,
  password,
  phone: phone.optional().or(z.literal("").transform(() => undefined)),
})
const login = z.object({ email, password: z.string().min(1, "Password is required").max(128) })
const updateMe = z.object({
  firstName: str(60).min(1).optional(),
  lastName: str(60).min(1).optional(),
  phone: phone.optional().or(z.literal("").transform(() => undefined)),
})
const changePassword = z.object({ currentPassword: z.string().min(1).max(128), newPassword: password })
const forgotPassword = z.object({ email })
const resetPassword = z.object({ token: z.string().min(20).max(200), password })
const address = z.object({
  label: optStr(40),
  address: str(200).min(3, "Address is required"),
  city: str(80).min(2, "City is required"),
  district: optStr(80),
  phone: phone.optional().or(z.literal("").transform(() => undefined)),
  isDefault: z.boolean().optional(),
})

// ── Orders ─────────────────────────────────────────────
const cartItems = z
  .array(z.object({ product: objectId, quantity: z.coerce.number().int().min(1).max(50) }))
  .min(1, "Your cart is empty")
  .max(50)
const quote = z.object({
  items: cartItems,
  couponCode: optStr(30),
  deliveryMethod: z.enum(["delivery", "pickup"]).default("delivery"),
})
const placeOrder = quote.extend({
  contact: z.object({
    firstName: str(60).min(1, "First name is required"),
    lastName: str(60).min(1, "Last name is required"),
    email,
    phone,
  }),
  address: z
    .object({ address: optStr(200), city: optStr(80), district: optStr(80) })
    .optional(),
  deliverySlot: z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a delivery date"), time: str(30) }),
  paymentMethod: z.enum(["cash", "card_on_delivery"]).default("cash"),
  notes: optStr(500),
})
const cancelOrder = z.object({ reason: optStr(300) })
const trackOrder = z.object({ order: str(30).min(4), contact: str(120).min(4) })

// ── Catalog ────────────────────────────────────────────
const productQuery = z.object({
  q: optStr(80),
  ids: optStr(1600),
  category: optStr(40),
  minPrice: num.min(0).optional(),
  maxPrice: num.min(0).optional(),
  dietary: optStr(60),
  inStock: bool.optional(),
  featured: bool.optional(),
  sort: z.enum(["newest", "price-asc", "price-desc", "name", "popular", "rating"]).optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(60).optional(),
})
const review = z.object({ rating: z.coerce.number().int().min(1).max(5), comment: optStr(1000) })

const productBody = z.object({
  name: str(120).min(2, "Name is required"),
  description: str(2000).min(5, "Description is required"),
  price: num.int("Price must be a whole number").min(0),
  compareAtPrice: num.min(0).optional().nullable(),
  category: str(40).min(1, "Category is required").toLowerCase(),
  badge: optStr(30),
  image: optStr(500),
  images: z.array(str(500)).max(8).optional(),
  ingredients: z.array(str(80)).max(40).optional(),
  allergens: z.array(str(40)).max(20).optional(),
  weight: optStr(40),
  stock: num.int().min(0).max(100000),
  lowStockThreshold: num.int().min(0).max(10000).optional(),
  inStock: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  isActive: z.boolean().optional(),
  dietary: z
    .object({ vegan: z.boolean().optional(), glutenFree: z.boolean().optional(), nutFree: z.boolean().optional() })
    .optional(),
})
const productPatch = productBody.partial()

const categoryBody = z.object({
  name: str(60).min(2),
  slug: optStr(60),
  description: optStr(300),
  image: optStr(500),
  sortOrder: num.int().optional(),
  isActive: z.boolean().optional(),
})

const couponBody = z
  .object({
    code: str(30).min(3).regex(/^[A-Za-z0-9_-]+$/, "Use letters, numbers, - or _ only").toUpperCase(),
    description: optStr(200),
    type: z.enum(["percent", "fixed"]),
    value: num.min(1),
    minOrder: num.min(0).optional(),
    maxDiscount: num.min(0).optional(),
    usageLimit: num.int().min(0).optional(),
    perUserLimit: num.int().min(0).optional(),
    startsAt: z.coerce.date().optional().nullable(),
    expiresAt: z.coerce.date().optional().nullable(),
    isActive: z.boolean().optional(),
  })
  .refine((c) => c.type !== "percent" || c.value <= 100, { message: "Percent must be 100 or less", path: ["value"] })

const settingsBody = z
  .object({
    storeName: str(80),
    phone: str(40),
    email: z.string().trim().email(),
    address: str(200),
    openingHours: str(100),
    deliveryFee: num.int().min(0),
    freeDeliveryThreshold: num.int().min(0),
    minOrderAmount: num.int().min(0),
    deliverySlots: z.array(z.string().trim().regex(/^\d{1,2}(AM|PM)-\d{1,2}(AM|PM)$/i, "Slots look like 9AM-12PM")).min(1).max(12),
    sameDayCutoffHour: num.int().min(0).max(23),
    maxDaysAhead: num.int().min(1).max(60),
    pickupEnabled: z.boolean(),
    acceptingOrders: z.boolean(),
    announcement: z.object({ enabled: z.boolean(), text: str(160) }),
  })
  .partial()

const staffBody = z.object({
  firstName: str(60).min(1),
  lastName: str(60).min(1),
  role: str(60).min(1),
  shift: str(60).min(1),
  phone: str(30).min(5),
  status: z.enum(["active", "off"]).optional(),
})

const contact = z.object({
  name: str(80).min(2, "Please enter your name"),
  email,
  phone: optStr(30),
  subject: optStr(120),
  message: str(3000).min(10, "Message should be at least 10 characters"),
})
const newsletter = z.object({ email })

module.exports = {
  objectId,
  register,
  login,
  updateMe,
  changePassword,
  forgotPassword,
  resetPassword,
  address,
  quote,
  placeOrder,
  cancelOrder,
  trackOrder,
  productQuery,
  review,
  productBody,
  productPatch,
  categoryBody,
  couponBody,
  settingsBody,
  staffBody,
  contact,
  newsletter,
}
