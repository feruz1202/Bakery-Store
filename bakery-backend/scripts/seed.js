/**
 * Seeds categories, products and coupons.
 *   npm run seed            → adds anything missing (keeps your existing data/images)
 *   npm run seed -- --reset → wipes products/categories/coupons first
 */
const { env, assertEnv } = require("../src/config/env")
const { connectDB, disconnectDB } = require("../src/config/db")
const Product = require("../src/models/product")
const Category = require("../src/models/category")
const Coupon = require("../src/models/coupon")
const { bootstrap, DEFAULT_CATEGORIES } = require("../src/bootstrap")

const { products, coupons } = require("./seedData")

async function run() {
  assertEnv()
  await connectDB(env.MONGODB_URI)
  const reset = process.argv.includes("--reset")
  if (reset) {
    await Promise.all([Product.deleteMany({}), Category.deleteMany({}), Coupon.deleteMany({})])
    console.log("Cleared products, categories and coupons")
  }

  for (const c of DEFAULT_CATEGORIES) await Category.updateOne({ slug: c.slug }, { $setOnInsert: c }, { upsert: true })

  let added = 0
  for (const p of products) {
    if (await Product.exists({ name: p.name })) continue
    await Product.create(p)
    added++
  }
  for (const c of coupons) await Coupon.updateOne({ code: c.code }, { $setOnInsert: c }, { upsert: true })

  await bootstrap()
  console.log(`Seed complete: ${added} new product(s), ${coupons.length} coupons ensured.`)
  await disconnectDB()
}

run().catch(async (err) => {
  console.error(err)
  await disconnectDB().catch(() => {})
  process.exit(1)
})

