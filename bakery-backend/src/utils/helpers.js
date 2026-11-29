const mongoose = require("mongoose")

const slugify = (str) =>
  String(str)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "item"

const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

const isObjectId = (id) => mongoose.isValidObjectId(id) && String(id).length === 24

/** Parse ?page & ?limit into safe numbers */
const paginate = (query, { defaultLimit = 12, maxLimit = 100 } = {}) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1)
  const limit = Math.min(maxLimit, Math.max(1, parseInt(query.limit, 10) || defaultLimit))
  return { page, limit, skip: (page - 1) * limit }
}

const pageMeta = (total, page, limit) => ({
  total,
  page,
  limit,
  pages: Math.max(1, Math.ceil(total / limit)),
})

/** Round to whole so'm */
const money = (n) => Math.round(Number(n) || 0)

const formatSom = (n) => `${money(n).toLocaleString("en-US").replace(/,/g, " ")} so'm`

module.exports = { slugify, escapeRegex, isObjectId, paginate, pageMeta, money, formatSom }
