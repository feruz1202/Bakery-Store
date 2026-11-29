const { test, before, after, beforeEach, describe } = require("node:test")
const assert = require("node:assert/strict")
const { setup, teardown, reset, makeUser, makeProduct, orderBody, Coupon, Product } = require("./setup")
const { checkSlot } = require("../src/services/orders")

let api
before(async () => {
  api = await setup()
})
after(teardown)
beforeEach(reset)

const auth = (t) => ({ Authorization: `Bearer ${t}` })

describe("auth", () => {
  test("register, login and /me", async () => {
    const { token, user } = await makeUser(api)
    assert.ok(token)
    assert.equal(user.role, "customer")
    assert.equal(user.password, undefined)
    const me = await api.get("/api/auth/me").set(auth(token))
    assert.equal(me.status, 200)
    assert.equal(me.body.user.email, user.email)
  })

  test("rejects NoSQL operator injection on login", async () => {
    await makeUser(api, "customer", "victim@test.com")
    const res = await api.post("/api/auth/login").send({ email: { $ne: null }, password: { $ne: null } })
    assert.equal(res.status, 400)
  })

  test("register cannot self-assign admin role", async () => {
    const res = await api
      .post("/api/auth/register")
      .send({ firstName: "E", lastName: "Vil", email: "evil@test.com", password: "secret123", role: "admin" })
    assert.equal(res.status, 201)
    assert.equal(res.body.user.role, "customer")
  })

  test("changing password revokes old tokens", async () => {
    const { token } = await makeUser(api)
    const res = await api
      .post("/api/auth/change-password")
      .set(auth(token))
      .send({ currentPassword: "secret123", newPassword: "newpass456" })
    assert.equal(res.status, 200)
    assert.equal((await api.get("/api/auth/me").set(auth(token))).status, 401)
    assert.equal((await api.get("/api/auth/me").set(auth(res.body.token))).status, 200)
  })
})

describe("catalog", () => {
  test("lists only active products with filters and pagination", async () => {
    await makeProduct({ name: "Visible Rye", price: 10000 })
    await makeProduct({ name: "Hidden Rye", isActive: false })
    await makeProduct({ name: "Pricey Cake", price: 200000, category: "cake" })
    const res = await api.get("/api/products?maxPrice=50000&limit=10")
    assert.equal(res.status, 200)
    assert.deepEqual(res.body.items.map((p) => p.name), ["Visible Rye"])
    assert.equal(res.body.meta.total, 1)
  })

  test("product detail by slug", async () => {
    const p = await makeProduct({ name: "Seeded Rye" })
    const res = await api.get(`/api/products/${p.slug}`)
    assert.equal(res.status, 200)
    assert.equal(res.body.product.name, "Seeded Rye")
  })
})

describe("orders", () => {
  test("server computes price — client totals are ignored", async () => {
    const p = await makeProduct({ price: 20000, stock: 10 })
    const res = await api
      .post("/api/orders")
      .send({ ...orderBody(p._id, 2), totalPrice: 1, discount: 999999, items: [{ product: String(p._id), quantity: 2, price: 1 }] })
    assert.equal(res.status, 201, JSON.stringify(res.body))
    assert.equal(res.body.order.subtotal, 40000)
    assert.equal(res.body.order.deliveryFee, 15000)
    assert.equal(res.body.order.discount, 0)
    assert.equal(res.body.order.totalPrice, 55000)
    assert.match(res.body.order.orderNumber, /^FC-\d{6}-[A-F0-9]{6}$/)
    assert.equal((await Product.findById(p._id)).stock, 8)
  })

  test("cannot oversell stock, including concurrent orders", async () => {
    const p = await makeProduct({ stock: 3 })
    const tooMany = await api.post("/api/orders").send(orderBody(p._id, 4))
    assert.equal(tooMany.status, 409)

    const results = await Promise.all([1, 2, 3, 4, 5].map(() => api.post("/api/orders").send(orderBody(p._id, 1))))
    const ok = results.filter((r) => r.status === 201).length
    assert.equal(ok, 3)
    assert.equal((await Product.findById(p._id)).stock, 0)
  })

  test("coupon applies server side and respects min order", async () => {
    const p = await makeProduct({ price: 50000, stock: 10 })
    await Coupon.create({ code: "TEN", type: "percent", value: 10, minOrder: 100000 })
    const low = await api.post("/api/orders/quote").send({ items: [{ product: String(p._id), quantity: 1 }], couponCode: "ten" })
    assert.equal(low.status, 400)
    const q = await api.post("/api/orders/quote").send({ items: [{ product: String(p._id), quantity: 2 }], couponCode: "ten" })
    assert.equal(q.status, 200)
    assert.equal(q.body.discount, 10000)
    assert.equal(q.body.deliveryFee, 0) // over free-delivery threshold
    assert.equal(q.body.totalPrice, 90000)
  })

  test("coupon usage limit is enforced", async () => {
    const p = await makeProduct({ price: 50000, stock: 10 })
    await Coupon.create({ code: "ONCE", type: "fixed", value: 5000, usageLimit: 1 })
    const a = await api.post("/api/orders").send(orderBody(p._id, 1, { couponCode: "ONCE" }))
    assert.equal(a.status, 201)
    const b = await api.post("/api/orders").send(orderBody(p._id, 1, { couponCode: "ONCE" }))
    assert.equal(b.status, 400)
  })

  test("users can only see their own orders (no IDOR)", async () => {
    const p = await makeProduct({ stock: 10 })
    const alice = await makeUser(api)
    const bob = await makeUser(api)
    const created = await api.post("/api/orders").set(auth(alice.token)).send(orderBody(p._id))
    const id = created.body.order._id
    assert.equal((await api.get(`/api/orders/mine/${id}`).set(auth(alice.token))).status, 200)
    assert.equal((await api.get(`/api/orders/mine/${id}`).set(auth(bob.token))).status, 404)
    assert.equal((await api.post(`/api/orders/mine/${id}/cancel`).set(auth(bob.token))).status, 404)
  })

  test("customer cancel restores stock and coupon use", async () => {
    const p = await makeProduct({ stock: 5, price: 50000 })
    await Coupon.create({ code: "BACK", type: "fixed", value: 1000, usageLimit: 1 })
    const u = await makeUser(api)
    const created = await api.post("/api/orders").set(auth(u.token)).send(orderBody(p._id, 2, { couponCode: "BACK" }))
    assert.equal((await Product.findById(p._id)).stock, 3)
    const res = await api.post(`/api/orders/mine/${created.body.order._id}/cancel`).set(auth(u.token)).send({})
    assert.equal(res.status, 200)
    assert.equal(res.body.order.status, "cancelled")
    assert.equal((await Product.findById(p._id)).stock, 5)
    assert.equal((await Coupon.findOne({ code: "BACK" })).usedCount, 0)
  })

  test("public tracking requires matching contact", async () => {
    const p = await makeProduct()
    const { body } = await api.post("/api/orders").send(orderBody(p._id))
    const num = body.order.orderNumber
    assert.equal((await api.post("/api/orders/track").send({ order: num, contact: "wrong@x.com" })).status, 404)
    const ok = await api.post("/api/orders/track").send({ order: num, contact: "901234567" })
    assert.equal(ok.status, 200)
    assert.equal(ok.body.order.status, "pending")
    assert.equal(ok.body.order.deliveryAddress, undefined)
  })

  test("delivery slot rules", () => {
    const settings = { deliverySlots: ["9AM-12PM", "6PM-9PM"], maxDaysAhead: 7, sameDayCutoffHour: 18 }
    // 2026-01-10 10:00 Tashkent = 05:00 UTC
    const now = new Date("2026-01-10T05:00:00Z")
    assert.throws(() => checkSlot(settings, { date: "2026-01-09", time: "9AM-12PM" }, now), /past/)
    assert.throws(() => checkSlot(settings, { date: "2026-01-10", time: "9AM-12PM" }, now), /already started/)
    assert.doesNotThrow(() => checkSlot(settings, { date: "2026-01-10", time: "6PM-9PM" }, now))
    assert.throws(() => checkSlot(settings, { date: "2026-01-30", time: "9AM-12PM" }, now), /days ahead/)
    assert.throws(() => checkSlot(settings, { date: "2026-01-11", time: "1AM-2AM" }, now), /valid delivery time/)
  })
})

describe("admin", () => {
  test("customers are blocked from admin API", async () => {
    const { token } = await makeUser(api)
    assert.equal((await api.get("/api/admin/dashboard").set(auth(token))).status, 403)
    assert.equal((await api.get("/api/admin/dashboard")).status, 401)
  })

  test("status flow is enforced and cancellation restores stock", async () => {
    const admin = await makeUser(api, "admin")
    const p = await makeProduct({ stock: 4 })
    const { body } = await api.post("/api/orders").send(orderBody(p._id, 2))
    const id = body.order._id
    const bad = await api.patch(`/api/admin/orders/${id}/status`).set(auth(admin.token)).send({ status: "delivered" })
    assert.equal(bad.status, 400)
    for (const status of ["confirmed", "preparing", "out_for_delivery", "delivered"]) {
      const r = await api.patch(`/api/admin/orders/${id}/status`).set(auth(admin.token)).send({ status })
      assert.equal(r.status, 200, `${status}: ${JSON.stringify(r.body)}`)
    }
    const final = await api.get(`/api/admin/orders/${id}`).set(auth(admin.token))
    assert.equal(final.body.order.paymentStatus, "paid")
    assert.equal(final.body.order.statusHistory.length, 5)
    const undo = await api.patch(`/api/admin/orders/${id}/status`).set(auth(admin.token)).send({ status: "cancelled" })
    assert.equal(undo.status, 400)
  })

  test("staff cannot change settings, admin can", async () => {
    const staff = await makeUser(api, "staff")
    const admin = await makeUser(api, "admin")
    assert.equal((await api.get("/api/admin/orders").set(auth(staff.token))).status, 200)
    assert.equal((await api.put("/api/admin/settings").set(auth(staff.token)).send({ deliveryFee: 1 })).status, 403)
    const ok = await api.put("/api/admin/settings").set(auth(admin.token)).send({ deliveryFee: 20000 })
    assert.equal(ok.status, 200)
    assert.equal(ok.body.settings.deliveryFee, 20000)
    assert.equal((await api.get("/api/settings")).body.deliveryFee, 20000)
  })

  test("product CRUD, validation and dashboard", async () => {
    const admin = await makeUser(api, "admin")
    const h = auth(admin.token)
    const bad = await api.post("/api/admin/products").set(h).send({ name: "X" })
    assert.equal(bad.status, 400)
    const noCat = await api.post("/api/admin/products").set(h).send({ name: "Bagel", description: "Chewy bagel", price: 8000, category: "nope", stock: 5 })
    assert.equal(noCat.status, 400)
    const created = await api.post("/api/admin/products").set(h).send({ name: "Bagel", description: "Chewy bagel", price: 8000, category: "bread", stock: 5 })
    assert.equal(created.status, 201)
    assert.equal(created.body.product.slug, "bagel")
    const id = created.body.product._id
    const adj = await api.patch(`/api/admin/products/${id}/stock`).set(h).send({ adjust: -10 })
    assert.equal(adj.status, 400)
    await api.post("/api/orders").send(orderBody(id, 1))
    const del = await api.delete(`/api/admin/products/${id}`).set(h)
    assert.equal(del.body.hidden, true) // has orders → hidden not deleted
    const dash = await api.get("/api/admin/dashboard?range=7").set(h)
    assert.equal(dash.status, 200)
    assert.equal(dash.body.kpis.orders.value, 1)
    assert.equal(dash.body.series.length, 7)
    const csv = await api.get("/api/admin/orders/export").set(h)
    assert.equal(csv.status, 200)
    assert.match(csv.text, /Bagel x1/)
  })
})
