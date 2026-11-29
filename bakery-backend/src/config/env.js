require("dotenv").config()

const list = (v, fallback = []) =>
  v ? v.split(",").map((s) => s.trim()).filter(Boolean) : fallback

const env = {
  NODE_ENV: process.env.NODE_ENV || "development",
  PORT: Number(process.env.PORT) || 5000,
  MONGODB_URI: process.env.MONGODB_URI,
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "7d",

  // Comma separated list of allowed frontend origins
  CLIENT_URLS: list(process.env.CLIENT_URLS, [
    "http://localhost:5173",
    "http://localhost:5174",
    "https://bakery-store.vercel.app",
    "https://bakery-store-six.vercel.app",
  ]),
  // Used to build links inside emails (password reset, order confirmation)
  PUBLIC_CLIENT_URL: process.env.PUBLIC_CLIENT_URL || "http://localhost:5173",

  // Bootstrap admin: created on start-up if no admin account exists yet
  ADMIN_EMAIL: process.env.ADMIN_EMAIL,
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,

  CLOUDINARY_CLOUD_NAME: (process.env.CLOUDINARY_CLOUD_NAME || "").trim(),
  CLOUDINARY_API_KEY: (process.env.CLOUDINARY_API_KEY || "").trim(),
  CLOUDINARY_API_SECRET: (process.env.CLOUDINARY_API_SECRET || "").trim(),

  SMTP_HOST: process.env.SMTP_HOST,
  SMTP_PORT: Number(process.env.SMTP_PORT) || 587,
  SMTP_USER: process.env.SMTP_USER,
  SMTP_PASS: process.env.SMTP_PASS,
  MAIL_FROM: process.env.MAIL_FROM || "Farine & Co. <no-reply@farine.co>",
}

env.isProd = env.NODE_ENV === "production"
env.isTest = env.NODE_ENV === "test"
env.cloudinaryEnabled = Boolean(
  env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET
)

function assertEnv() {
  const missing = ["MONGODB_URI", "JWT_SECRET"].filter((k) => !env[k])
  if (missing.length) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`)
  }
  if (env.isProd && env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET must be at least 32 characters in production")
  }
}

module.exports = { env, assertEnv }
