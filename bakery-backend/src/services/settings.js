const { Settings } = require("../models/misc")

let cache = null
let cachedAt = 0
const TTL = 30 * 1000

async function getSettings({ fresh = false } = {}) {
  if (!fresh && cache && Date.now() - cachedAt < TTL) return cache
  let doc = await Settings.findOne({ key: "store" })
  if (!doc) doc = await Settings.create({ key: "store" })
  cache = doc.toObject()
  cachedAt = Date.now()
  return cache
}

async function updateSettings(patch) {
  const doc = await Settings.findOneAndUpdate({ key: "store" }, { $set: patch }, { returnDocument: "after", upsert: true, runValidators: true })
  cache = doc.toObject()
  cachedAt = Date.now()
  return cache
}

const clearSettingsCache = () => {
  cache = null
}

module.exports = { getSettings, updateSettings, clearSettingsCache }
