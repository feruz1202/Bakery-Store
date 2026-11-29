// Smaller supporting models
const mongoose = require("mongoose")

const staffSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    role: { type: String, required: true, trim: true },
    shift: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    status: { type: String, enum: ["active", "off"], default: "active" },
  },
  { timestamps: true }
)

const subscriberSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
)

const messageSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: String,
    subject: { type: String, trim: true },
    message: { type: String, required: true },
    status: { type: String, enum: ["new", "read", "archived"], default: "new", index: true },
  },
  { timestamps: true }
)

const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: "store", unique: true },
    storeName: { type: String, default: "Farine & Co." },
    phone: { type: String, default: "+998 90 123 45 67" },
    email: { type: String, default: "hello@farine.co" },
    address: { type: String, default: "12 Amir Temur Avenue, Tashkent" },
    openingHours: { type: String, default: "Mon–Sun · 7:00 – 21:00" },
    deliveryFee: { type: Number, default: 15000 },
    freeDeliveryThreshold: { type: Number, default: 100000 },
    minOrderAmount: { type: Number, default: 0 },
    deliverySlots: { type: [String], default: ["9AM-12PM", "12PM-3PM", "3PM-6PM", "6PM-9PM"] },
    // Orders for today are only accepted before this hour (store time)
    sameDayCutoffHour: { type: Number, default: 18, min: 0, max: 23 },
    maxDaysAhead: { type: Number, default: 14, min: 1, max: 60 },
    pickupEnabled: { type: Boolean, default: true },
    acceptingOrders: { type: Boolean, default: true },
    announcement: {
      enabled: { type: Boolean, default: true },
      text: { type: String, default: "Free delivery on orders over 100 000 so'm" },
    },
  },
  { timestamps: true }
)

module.exports = {
  Staff: mongoose.models.Staff || mongoose.model("Staff", staffSchema),
  Subscriber: mongoose.models.Subscriber || mongoose.model("Subscriber", subscriberSchema),
  Message: mongoose.models.Message || mongoose.model("Message", messageSchema),
  Settings: mongoose.models.Settings || mongoose.model("Settings", settingsSchema),
}
