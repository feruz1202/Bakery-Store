const mongoose = require("mongoose")
const { slugify } = require("../utils/helpers")

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, unique: true, sparse: true, index: true },
    description: { type: String, required: true, maxlength: 2000 },
    ingredients: { type: [String], default: [] },
    allergens: { type: [String], default: [] },
    price: { type: Number, required: true, min: 0 },
    // Optional "was" price for showing a sale
    compareAtPrice: { type: Number, min: 0 },
    // Category slug (see Category model). Kept as a string so existing data stays valid.
    category: { type: String, required: true, lowercase: true, trim: true, index: true },
    badge: { type: String, trim: true, maxlength: 30 },
    image: { type: String },
    images: { type: [String], default: [] },
    weight: { type: String, trim: true, maxlength: 40 },
    // Admin toggle: "available for sale". Real availability also requires stock > 0.
    inStock: { type: Boolean, default: true },
    stock: { type: Number, default: 0, min: 0 },
    lowStockThreshold: { type: Number, default: 5, min: 0 },
    dietary: {
      vegan: { type: Boolean, default: false },
      glutenFree: { type: Boolean, default: false },
      nutFree: { type: Boolean, default: false },
    },
    isFeatured: { type: Boolean, default: false },
    // Unpublished products are hidden from the shop but kept for order history
    isActive: { type: Boolean, default: true },
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    soldCount: { type: Number, default: 0 },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
)

productSchema.index({ name: "text", description: "text" })
productSchema.index({ isActive: 1, category: 1, price: 1 })

productSchema.virtual("available").get(function () {
  return Boolean(this.isActive !== false && this.inStock && this.stock > 0)
})

productSchema.pre("validate", async function () {
  // Slugs are generated once and then kept stable so shared links never break
  if (this.slug || !this.name) return
  const base = slugify(this.name)
  let slug = base
  let n = 1
  const Model = this.constructor
  while (await Model.exists({ slug, _id: { $ne: this._id } })) slug = `${base}-${++n}`
  this.slug = slug
})

module.exports = mongoose.models.Product || mongoose.model("Product", productSchema)
