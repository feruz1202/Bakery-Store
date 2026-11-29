// Newsletter + contact form
const router = require("express").Router()
const { Subscriber, Message } = require("../models/misc")
const S = require("../validation/schemas")
const validate = require("../middleware/validate")
const { formLimiter } = require("../middleware/rateLimits")

router.post("/newsletter", formLimiter, validate(S.newsletter), async (req, res) => {
  await Subscriber.updateOne({ email: req.body.email }, { $set: { isActive: true } }, { upsert: true })
  res.status(201).json({ message: "You're subscribed! Watch your inbox for fresh deals." })
})

router.post("/contact", formLimiter, validate(S.contact), async (req, res) => {
  await Message.create(req.body)
  res.status(201).json({ message: "Thanks for reaching out — we'll reply within one business day." })
})

module.exports = router
