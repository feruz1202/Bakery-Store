// One-off, idempotent start-up tasks. Safe to run on every boot.
const User = require("./models/user")
const Product = require("./models/product")
const Category = require("./models/category")
const { env } = require("./config/env")
const { getSettings } = require("./services/settings")

const DEFAULT_CATEGORIES = [
  { name: "Bread", slug: "bread", sortOrder: 1, description: "Sourdough, country loaves and daily bread" },
  { name: "Pastry", slug: "pastry", sortOrder: 2, description: "Croissants, somsa and laminated delights" },
  { name: "Cakes", slug: "cake", sortOrder: 3, description: "Celebration cakes and cupcakes" },
  { name: "Cookies & Pies", slug: "cookie", sortOrder: 4, description: "Cookies, tarts and pies" },
  { name: "Drinks", slug: "drink", sortOrder: 5, description: "Fresh mocktails and refreshers" },
]

async function ensureAdmin() {
  if (await User.exists({ role: "admin" })) return
  if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD) {
    if (!env.isTest) console.warn("[bootstrap] No admin account exists. Set ADMIN_EMAIL and ADMIN_PASSWORD to create one.")
    return
  }
  const email = env.ADMIN_EMAIL.toLowerCase()
  let user = await User.findOne({ email })
  if (user) {
    user.role = "admin"
  } else {
    user = new User({ firstName: "Admin", lastName: "Farine", email, role: "admin" })
    await user.setPassword(env.ADMIN_PASSWORD)
  }
  await user.save()
  console.log(`[bootstrap] Admin account ready: ${email}`)
}

async function ensureCategories() {
  // First boot: create the default categories. Always: make sure every category
  // a product uses exists, so no product is orphaned.
  const fresh = (await Category.estimatedDocumentCount()) === 0
  const wanted = fresh ? [...DEFAULT_CATEGORIES] : []
  for (const slug of await Product.distinct("category")) {
    if (slug && !wanted.some((c) => c.slug === slug)) {
      const def = DEFAULT_CATEGORIES.find((c) => c.slug === slug)
      wanted.push(def || { name: slug.charAt(0).toUpperCase() + slug.slice(1), slug, sortOrder: 99 })
    }
  }
  for (const c of wanted) {
    await Category.updateOne({ slug: c.slug }, { $setOnInsert: c }, { upsert: true })
  }
}

async function migrateProducts() {
  // Older products have no slug/isActive — fill them in
  const legacy = await Product.find({ $or: [{ slug: { $exists: false } }, { slug: null }] })
  for (const p of legacy) {
    p.slug = undefined
    await p.save()
  }
  await Product.updateMany({ isActive: { $exists: false } }, { $set: { isActive: true } })
  if (legacy.length) console.log(`[bootstrap] Migrated ${legacy.length} product(s)`)
}

async function bootstrap() {
  await getSettings({ fresh: true })
  await migrateProducts()
  await ensureCategories()
  await ensureAdmin()
}

module.exports = { bootstrap, DEFAULT_CATEGORIES }
