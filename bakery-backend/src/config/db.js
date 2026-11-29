const mongoose = require("mongoose")

mongoose.set("strictQuery", true)

async function connectDB(uri) {
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 30000,
    socketTimeoutMS: 45000,
  })
  return mongoose.connection
}

async function disconnectDB() {
  await mongoose.disconnect()
}

module.exports = { connectDB, disconnectDB }
