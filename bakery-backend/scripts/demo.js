/**
 * Runs the API against a throw-away in-memory MongoDB with demo data.
 * Great for trying things out without touching your real database.
 *   npm run demo
 * Demo logins: admin@demo.test / demo-admin-123   ·   jane@demo.test / demo-user-123
 */
process.env.NODE_ENV = process.env.NODE_ENV || "development"
const { MongoMemoryServer } = require("mongodb-memory-server")

async function main() {
  const mongod = await MongoMemoryServer.create()
  process.env.MONGODB_URI = mongod.getUri("farine-demo")
  process.env.JWT_SECRET = process.env.JWT_SECRET || "demo-secret-demo-secret-demo-secret-1234"
  process.env.ADMIN_EMAIL = "admin@demo.test"
  process.env.ADMIN_PASSWORD = "demo-admin-123"
  process.env.CLOUDINARY_CLOUD_NAME = ""
  process.env.DISABLE_RATE_LIMIT = "true" // testers behind a tunnel share one IP // store uploads locally in demo mode

  const { connectDB } = require("../src/config/db")
  const { bootstrap, DEFAULT_CATEGORIES } = require("../src/bootstrap")
  const Product = require("../src/models/product")
  const Category = require("../src/models/category")
  const Coupon = require("../src/models/coupon")
  const User = require("../src/models/user")
  const Order = require("../src/models/order")
  const Review = require("../src/models/review")
  const { Message, Subscriber, Staff } = require("../src/models/misc")

  await connectDB(process.env.MONGODB_URI)
  await bootstrap()
  for (const c of DEFAULT_CATEGORIES) await Category.updateOne({ slug: c.slug }, { $setOnInsert: c }, { upsert: true })

  const { products, coupons } = require("./seedData")
  const created = await Product.create(products)
  await Coupon.create(coupons)

  const jane = new User({ firstName: "Jane", lastName: "Karimova", email: "jane@demo.test", phone: "+998 90 111 22 33", addresses: [{ label: "Home", address: "14 Navoi Street, apt 5", city: "Tashkent", district: "Yunusobod", isDefault: true }] })
  await jane.setPassword("demo-user-123")
  await jane.save()

  // A few weeks of historic orders so the dashboard has something to show
  const statuses = ["delivered", "delivered", "delivered", "delivered", "cancelled", "out_for_delivery", "preparing", "confirmed", "pending", "pending"]
  const names = [["Aziz", "Rahimov"], ["Madina", "Yusupova"], ["Timur", "Saidov"], ["Elena", "Kim"], ["Jasur", "Tursunov"]]
  for (let i = 0; i < 60; i++) {
    const daysAgo = Math.floor(Math.random() * 45)
    const when = new Date(Date.now() - daysAgo * 864e5 - Math.random() * 864e5)
    const picks = created.filter((p) => p.stock > 0).sort(() => Math.random() - 0.5).slice(0, 1 + Math.floor(Math.random() * 3))
    const items = picks.map((p) => ({ product: p._id, name: p.name, price: p.price, image: p.image, quantity: 1 + Math.floor(Math.random() * 3) }))
    const subtotal = items.reduce((s, x) => s + x.price * x.quantity, 0)
    const deliveryFee = subtotal >= 100000 ? 0 : 15000
    const status = daysAgo > 2 ? (Math.random() < 0.1 ? "cancelled" : "delivered") : statuses[i % statuses.length]
    const [firstName, lastName] = i % 4 === 0 ? ["Jane", "Karimova"] : names[i % names.length]
    await Order.create({
      orderNumber: `FC-DEMO-${String(i + 1).padStart(4, "0")}`,
      user: i % 4 === 0 ? jane._id : undefined,
      items, subtotal, deliveryFee, discount: 0, totalPrice: subtotal + deliveryFee,
      deliveryAddress: { firstName, lastName, email: i % 4 === 0 ? "jane@demo.test" : `${firstName.toLowerCase()}@example.com`, phone: "+998 90 555 00 " + String(10 + (i % 80)), address: `${10 + i} Amir Temur Ave`, city: "Tashkent", district: "Mirzo Ulugbek" },
      deliverySlot: { date: when.toISOString().slice(0, 10), time: ["9AM-12PM", "12PM-3PM", "3PM-6PM"][i % 3] },
      status,
      paymentStatus: status === "delivered" ? "paid" : "pending",
      statusHistory: [{ status: "pending", at: when, note: "Order placed" }, ...(status !== "pending" ? [{ status, at: new Date(when.getTime() + 3600e3) }] : [])],
      createdAt: when,
      updatedAt: when,
    })
    for (const it of items) await Product.updateOne({ _id: it.product }, { $inc: { soldCount: it.quantity } })
  }

  const reviews = [[0, 5, "Best sourdough in Tashkent, hands down."], [1, 5, "Flaky, buttery perfection."], [0, 4, "Lovely crust. Wish it came in a smaller size too."], [3, 5, "Ordered for a birthday — everyone loved it!"], [8, 5, "Just like my grandmother's non."]]
  const reviewers = ["Sardor", "Lola", "Bekzod", "Nilufar", "Rustam"]
  for (const [n, [idx, rating, comment]] of reviews.entries()) {
    const u = new User({ firstName: reviewers[n], lastName: "Demo", email: `reviewer${n}@demo.test` })
    await u.setPassword("demo-user-123")
    await u.save()
    await Review.create({ product: created[idx]._id, user: u._id, name: `${u.firstName} D.`, rating, comment, verifiedPurchase: true })
    await Review.refreshProductRating(created[idx]._id)
  }
  await Message.create({ name: "Dilnoza", email: "dilnoza@example.com", subject: "Wedding cake", message: "Hi! Do you make 3-tier wedding cakes for around 80 guests? Our date is in March." })
  await Subscriber.create([{ email: "fan1@example.com" }, { email: "fan2@example.com" }])
  await Staff.create([
    { firstName: "Marie", lastName: "Fontaine", role: "Head Baker", shift: "Early (3AM–11AM)", phone: "+998 90 100 00 01" },
    { firstName: "Aziz", lastName: "Karimov", role: "Pastry Chef", shift: "Morning (5AM–1PM)", phone: "+998 90 100 00 02" },
    { firstName: "Otabek", lastName: "Nazarov", role: "Courier", shift: "Day (9AM–5PM)", phone: "+998 90 100 00 03", status: "off" },
  ])

  const { createApp } = require("../src/app")
  const port = Number(process.env.PORT) || 5000
  createApp().listen(port, () => {
    console.log(`\n🥐 Demo API running on http://localhost:${port}`)
    console.log("   Admin: admin@demo.test / demo-admin-123")
    console.log("   Customer: jane@demo.test / demo-user-123")
    console.log("   Data is in memory and disappears when you stop this process.\n")
  })
  const stop = async () => { await mongod.stop(); process.exit(0) }
  process.on("SIGINT", stop)
  process.on("SIGTERM", stop)
}

main().catch((e) => { console.error(e); process.exit(1) })
