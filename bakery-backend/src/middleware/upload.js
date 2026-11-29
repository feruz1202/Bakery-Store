const multer = require("multer")
const { badRequest } = require("../utils/AppError")

const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/avif"]

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED.includes(file.mimetype)) return cb(badRequest("Only JPG, PNG, WEBP or AVIF images are allowed"))
    cb(null, true)
  },
})

module.exports = { upload, ALLOWED }
