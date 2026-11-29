const fs = require("fs/promises")
const path = require("path")
const crypto = require("crypto")
const cloudinary = require("cloudinary").v2
const { env } = require("../config/env")

const UPLOAD_DIR = path.join(__dirname, "..", "..", "uploads")

if (env.cloudinaryEnabled) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
  })
}

const EXT = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/avif": ".avif" }

/**
 * Stores an uploaded image. Uses Cloudinary when configured; otherwise saves to
 * ./uploads (handy for local dev — not persistent on most hosts).
 */
async function storeImage(file, req) {
  if (env.cloudinaryEnabled) {
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: "farineandco",
          transformation: [{ width: 1200, height: 1200, crop: "limit" }, { quality: "auto" }, { fetch_format: "auto" }],
        },
        (err, res) => (err ? reject(err) : resolve(res))
      )
      stream.end(file.buffer)
    })
    return { url: result.secure_url, public_id: result.public_id }
  }

  await fs.mkdir(UPLOAD_DIR, { recursive: true })
  const name = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${EXT[file.mimetype] || ".jpg"}`
  await fs.writeFile(path.join(UPLOAD_DIR, name), file.buffer)
  const base = `${req.protocol}://${req.get("host")}`
  return { url: `${base}/uploads/${name}`, public_id: `local:${name}` }
}

async function deleteImage(publicId) {
  if (!publicId) return
  if (publicId.startsWith("local:")) {
    const name = path.basename(publicId.slice(6))
    await fs.unlink(path.join(UPLOAD_DIR, name)).catch(() => {})
    return
  }
  if (env.cloudinaryEnabled) await cloudinary.uploader.destroy(publicId)
}

module.exports = { storeImage, deleteImage, UPLOAD_DIR }
