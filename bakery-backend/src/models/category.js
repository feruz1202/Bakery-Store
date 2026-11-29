const mongoose = require("mongoose")
const { slugify } = require("../utils/helpers")

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    slug: { type: String, required: true, unique: true, lowercase: true },
    description: { type: String, maxlength: 300 },
    image: String,
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
)

categorySchema.pre("validate", function () {
  if (!this.slug && this.name) this.slug = slugify(this.name)
})

module.exports = mongoose.models.Category || mongoose.model("Category", categorySchema)
