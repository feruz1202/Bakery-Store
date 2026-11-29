const mongoose = require("mongoose")
const bcrypt = require("bcryptjs")

const addressSchema = new mongoose.Schema(
  {
    label: { type: String, trim: true, maxlength: 40, default: "Home" },
    address: { type: String, trim: true, required: true, maxlength: 200 },
    city: { type: String, trim: true, required: true, maxlength: 80 },
    district: { type: String, trim: true, maxlength: 80 },
    phone: { type: String, trim: true, maxlength: 30 },
    isDefault: { type: Boolean, default: false },
  },
  { _id: true }
)

const userSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true, maxlength: 60 },
    lastName: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    phone: { type: String, trim: true, maxlength: 30 },
    role: { type: String, enum: ["customer", "staff", "admin"], default: "customer" },
    addresses: { type: [addressSchema], default: [] },
    wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
    isActive: { type: Boolean, default: true },
    // Incrementing this invalidates every JWT issued before (logout everywhere / password change)
    tokenVersion: { type: Number, default: 0 },
    passwordResetToken: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
    lastLoginAt: Date,
  },
  { timestamps: true }
)

userSchema.index({ role: 1, createdAt: -1 })

userSchema.methods.setPassword = async function (plain) {
  this.password = await bcrypt.hash(plain, 12)
}

userSchema.methods.checkPassword = function (plain) {
  return bcrypt.compare(plain, this.password)
}

userSchema.methods.toPublic = function () {
  return {
    _id: this._id,
    firstName: this.firstName,
    lastName: this.lastName,
    email: this.email,
    phone: this.phone,
    role: this.role,
    addresses: this.addresses,
    wishlist: this.wishlist,
    createdAt: this.createdAt,
  }
}

module.exports = mongoose.models.User || mongoose.model("User", userSchema)
