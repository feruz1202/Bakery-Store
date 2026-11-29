/**
 * Create or promote an admin / staff account.
 *   npm run create-admin -- you@example.com "StrongPassw0rd" [admin|staff]
 * Never hard-code passwords in this file.
 */
const { env, assertEnv } = require("../src/config/env")
const { connectDB, disconnectDB } = require("../src/config/db")
const User = require("../src/models/user")

async function run() {
  const [email, password, role = "admin"] = process.argv.slice(2)
  if (!email || !password) {
    console.error('Usage: npm run create-admin -- <email> "<password>" [admin|staff]')
    process.exit(1)
  }
  if (!["admin", "staff"].includes(role)) throw new Error("Role must be admin or staff")
  if (password.length < 10) throw new Error("Use a password of at least 10 characters")

  assertEnv()
  await connectDB(env.MONGODB_URI)
  let user = await User.findOne({ email: email.toLowerCase() })
  if (!user) user = new User({ firstName: role === "admin" ? "Admin" : "Staff", lastName: "Farine", email })
  user.role = role
  user.isActive = true
  await user.setPassword(password)
  user.tokenVersion = (user.tokenVersion || 0) + 1
  await user.save()
  console.log(`${role} account ready: ${user.email}`)
  await disconnectDB()
}

run().catch(async (err) => {
  console.error(err.message)
  await disconnectDB().catch(() => {})
  process.exit(1)
})
