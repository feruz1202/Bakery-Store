process.env.NODE_ENV = "test"
process.env.JWT_SECRET = "test-secret-test-secret-test-secret-123"
process.env.MONGODB_URI = "mongodb://placeholder"
process.env.ADMIN_EMAIL = ""
process.env.ADMIN_PASSWORD = ""
process.env.SMTP_HOST = ""

const { MongoMemoryServer } = require("mongodb-memory-server")
const mongoose = require("mongoose")
const request = require("supertest")
const { createApp } = require("../src/app")
const { bootstrap } = require("../src/bootstrap")
const { clearSettingsCache } = require("../src/services/settings")
const User = require("../src/models/user")
const Product = require("../src/models/product")
const Coupon = require("../src/models/coupon")
const { storeNow, addDays } = require("../src/services/time")

let mongod
async function setup() {
  mongod = await MongoMemoryServer.create()
  await mongoose.connect(mongod.getUri())
  await bootstrap()
  return request(createApp())
}

async function teardown() {
  await mongoose.disconnect()
  if (mongod) await mongod.stop()
}

async function reset() {
  const cols = await mongoose.connection.db.collections()
  await Promise.all(cols.map((c) => c.deleteMany({})))
  clearSettingsCache()
  await bootstrap()
}

async function makeUser(api, role = "customer", email = `${role}${Date.now()}${Math.random()}@test.com`) {
  const res = await api.post("/api/auth/register").send({ firstName: "Test", lastName: "User", email, password: "secret123" })
  if (role !== "customer") await User.updateOne({ email }, { role })
  const login = await api.post("/api/auth/login").send({ email, password: "secret123" })
  return { token: login.body.token, user: login.body.user, email, registerRes: res }
}

const makeProduct = (over = {}) =>
  Product.create({ name: `Loaf ${Math.random()}`, description: "Tasty bread", price: 20000, category: "bread", stock: 5, ...over })

const tomorrow = () => addDays(storeNow().date, 1)

const orderBody = (productId, quantity = 1, extra = {}) => ({
  items: [{ product: String(productId), quantity }],
  contact: { firstName: "Ali", lastName: "Valiyev", email: "ali@test.com", phone: "+998901234567" },
  address: { address: "1 Navoi St", city: "Tashkent", district: "Yunusobod" },
  deliverySlot: { date: tomorrow(), time: "9AM-12PM" },
  paymentMethod: "cash",
  ...extra,
})

module.exports = { setup, teardown, reset, makeUser, makeProduct, orderBody, Coupon, Product, User }
