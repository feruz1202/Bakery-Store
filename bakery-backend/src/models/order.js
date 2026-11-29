const mongoose = require("mongoose")

const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "preparing",
  "ready", // ready for pickup / dispatch
  "out_for_delivery",
  "delivered",
  "cancelled",
]

// Which status may follow which. Keeps the admin from e.g. un-cancelling an order.
const STATUS_FLOW = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["ready", "out_for_delivery", "cancelled"],
  ready: ["out_for_delivery", "delivered", "cancelled"],
  out_for_delivery: ["delivered", "cancelled"],
  delivered: [],
  cancelled: [],
}

const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
    name: String,
    price: Number,
    quantity: { type: Number, min: 1 },
    image: String,
  },
  { _id: false }
)

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, unique: true, sparse: true },
    // Optional: guest checkout is allowed
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
    items: { type: [orderItemSchema], required: true },
    subtotal: { type: Number, default: 0 },
    deliveryFee: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    couponCode: String,
    totalPrice: { type: Number, required: true },
    deliveryMethod: { type: String, enum: ["delivery", "pickup"], default: "delivery" },
    deliveryAddress: {
      firstName: String,
      lastName: String,
      email: String,
      phone: String,
      address: String,
      city: String,
      district: String,
      notes: String,
    },
    deliverySlot: { date: String, time: String },
    status: { type: String, enum: ORDER_STATUSES, default: "pending", index: true },
    statusHistory: [
      {
        _id: false,
        status: String,
        note: String,
        at: { type: Date, default: Date.now },
        by: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      },
    ],
    paymentMethod: { type: String, enum: ["cash", "card_on_delivery"], default: "cash" },
    paymentStatus: { type: String, enum: ["pending", "paid", "failed", "refunded"], default: "pending" },
    cancelReason: String,
    adminNotes: { type: String, maxlength: 1000 },
    stockRestored: { type: Boolean, default: false },
  },
  { timestamps: true }
)

orderSchema.index({ createdAt: -1 })
orderSchema.index({ "deliveryAddress.phone": 1 })

orderSchema.statics.STATUSES = ORDER_STATUSES
orderSchema.statics.STATUS_FLOW = STATUS_FLOW

module.exports = mongoose.models.Order || mongoose.model("Order", orderSchema)
module.exports.ORDER_STATUSES = ORDER_STATUSES
module.exports.STATUS_FLOW = STATUS_FLOW
