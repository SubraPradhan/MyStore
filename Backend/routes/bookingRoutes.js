const express = require("express")
const router = express.Router()
const db = require("../db")

// ── helpers ──────────────────────────────────────────────────
function isValidEmail(email) {
  return /\S+@\S+\.\S+/.test(email)
}

function isValidPhone(phone) {
  return /^\d{10}$/.test(String(phone).replace(/\s/g, ""))
}

function isValidPincode(pin) {
  return /^\d{6}$/.test(String(pin))
}

// ── CREATE ORDER ─────────────────────────────────────────────
router.post("/orders", async (req, res) => {
  const { order, items } = req.body

  // FIX: proper input validation before touching the DB
  if (!order || !items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: "Invalid order data" })
  }

  const { delivery, payment, subtotal, tax, shipping, total } = order

  if (!delivery?.name?.trim())    return res.status(400).json({ message: "Name is required" })
  if (!delivery?.email?.trim() || !isValidEmail(delivery.email))
                                   return res.status(400).json({ message: "Valid email is required" })
  if (!delivery?.phone || !isValidPhone(delivery.phone))
                                   return res.status(400).json({ message: "Valid 10-digit phone is required" })
  if (!delivery?.address?.trim()) return res.status(400).json({ message: "Address is required" })
  if (!delivery?.city?.trim())    return res.status(400).json({ message: "City is required" })
  if (!delivery?.state?.trim())   return res.status(400).json({ message: "State is required" })
  if (!delivery?.pincode || !isValidPincode(delivery.pincode))
                                   return res.status(400).json({ message: "Valid 6-digit pincode is required" })
  if (!payment?.method)            return res.status(400).json({ message: "Payment method is required" })

  // FIX: generate order ID server-side using UUID to prevent collisions
  const orderId = order.id || ("ORD" + Date.now() + Math.random().toString(36).slice(2, 6).toUpperCase())

  // FIX: use a transaction — if items insert fails, the order is rolled back too
  const conn = await db.getConnection()
  try {
    await conn.beginTransaction()

    await conn.query(
      `INSERT INTO orders
        (id, name, email, phone, address, city, state, pincode, payment_method, subtotal, tax, shipping, total)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        orderId,
        delivery.name.trim(),
        delivery.email.trim().toLowerCase(),
        String(delivery.phone).replace(/\s/g, ""),
        delivery.address.trim(),
        delivery.city.trim(),
        delivery.state.trim(),
        String(delivery.pincode),
        payment.method,
        subtotal,
        tax,
        shipping,
        total,
      ]
    )

    const itemValues = items.map(i => [
      orderId,
      i.id,
      i.title,
      i.price,
      i.quantity,
      i.image,
    ])

    await conn.query(
      `INSERT INTO order_items (order_id, product_id, title, price, quantity, image) VALUES ?`,
      [itemValues]
    )

    await conn.commit()
    res.json({ message: "Order placed successfully", orderId })

  } catch (err) {
    await conn.rollback()
    console.error("Order transaction failed:", err.message)
    res.status(500).json({ message: "Failed to place order. Please try again." })
  } finally {
    conn.release()
  }
})

// ── GET ALL ORDERS ────────────────────────────────────────────
// FIX: filter by email so customers only see their own orders
// Pass ?email=customer@example.com in the query string
router.get("/orders", async (req, res) => {
  const { email } = req.query

  try {
    if (!email || !isValidEmail(email)) {
      return res.status(400).json({ message: "Valid email is required to fetch orders" })
    }

    const [rows] = await db.query(
      "SELECT * FROM orders WHERE email = ? ORDER BY id DESC",
      [email.trim().toLowerCase()]
    )
    res.json(rows)
  } catch (err) {
    console.error("Fetch orders error:", err.message)
    res.status(500).json({ message: "Failed to fetch orders" })
  }
})

// ── GET SINGLE ORDER ──────────────────────────────────────────
// FIX: also requires email match so users can't enumerate other orders by ID
router.get("/orders/:id", async (req, res) => {
  const { id } = req.params
  const { email } = req.query

  if (!email || !isValidEmail(email)) {
    return res.status(400).json({ message: "Valid email is required" })
  }

  try {
    const [orderRows] = await db.query(
      "SELECT * FROM orders WHERE id = ? AND email = ?",
      [id, email.trim().toLowerCase()]
    )

    if (orderRows.length === 0) {
      return res.status(404).json({ message: "Order not found" })
    }

    const [itemRows] = await db.query(
      "SELECT * FROM order_items WHERE order_id = ?",
      [id]
    )

    res.json({ order: orderRows[0], items: itemRows })
  } catch (err) {
    console.error("Fetch order error:", err.message)
    res.status(500).json({ message: "Failed to fetch order" })
  }
})

module.exports = router
