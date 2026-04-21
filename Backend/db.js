require("dotenv").config()
const mysql = require("mysql2/promise")

// FIX: use a connection pool (promise-based) instead of a single callback connection
// This enables async/await and transactions throughout the app
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
})

// Test the connection on startup
pool.getConnection()
  .then(conn => {
    console.log("MySQL connected")
    conn.release()
  })
  .catch(err => {
    console.error("DB connection failed:", err.message)
    process.exit(1)
  })

module.exports = pool
