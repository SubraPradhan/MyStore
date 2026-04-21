require("dotenv").config()
const express = require("express")
const cors = require("cors")

const app = express()

// FIX: restrict CORS to your frontend URL only
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:5173",
  methods: ["GET", "POST"],
}))

app.use(express.json())

app.get("/", (req, res) => {
  res.json({ status: "ok", message: "MyStore API is running" })
})

const bookingRoutes = require("./routes/bookingRoutes")
app.use("/api", bookingRoutes)

// 404 fallback
app.use((req, res) => {
  res.status(404).json({ message: "Route not found" })
})

// Global error handler
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err)
  res.status(500).json({ message: "Internal server error" })
})

const PORT = process.env.PORT || 5000
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})
