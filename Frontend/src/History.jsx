import { useEffect, useState } from "react"

export default function History() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [email, setEmail] = useState("")
  const [searched, setSearched] = useState(false)

  const [selectedOrder, setSelectedOrder] = useState(null)
  const [orderItems, setOrderItems] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [modalLoading, setModalLoading] = useState(false)

  // Pre-fill email from last placed order
  useEffect(() => {
    try {
      const last = localStorage.getItem("lastOrder")
      if (last) {
        const parsed = JSON.parse(last)
        if (parsed?.delivery?.email) setEmail(parsed.delivery.email)
      }
    } catch {}
  }, [])

  const fetchOrders = async () => {
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) {
      setError("Please enter a valid email address")
      return
    }
    setLoading(true)
    setError("")
    setSearched(true)
    try {
      const res = await fetch(`http://localhost:5000/api/orders?email=${encodeURIComponent(email.trim())}`)
      if (!res.ok) throw new Error("Failed to fetch orders")
      const data = await res.json()
      setOrders(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error(err)
      setError("Failed to load orders. Is the backend running?")
    } finally {
      setLoading(false)
    }
  }

  const handleViewDetails = async (id) => {
    setShowModal(true)
    setSelectedOrder(null)
    setOrderItems([])
    setModalLoading(true)
    try {
      const res = await fetch(
        `http://localhost:5000/api/orders/${id}?email=${encodeURIComponent(email.trim())}`
      )
      if (!res.ok) throw new Error("Failed to fetch order details")
      const data = await res.json()
      // FIX: backend returns { order, items } — map both correctly
      setSelectedOrder(data.order || null)
      setOrderItems(Array.isArray(data.items) ? data.items : [])
    } catch (err) {
      console.error(err)
      setSelectedOrder(null)
      setOrderItems([])
    } finally {
      setModalLoading(false)
    }
  }

  const closeModal = () => {
    setShowModal(false)
    setSelectedOrder(null)
    setOrderItems([])
  }

  return (
    <div className="history-page">
      <h2 className="history-title">Order History</h2>

      {/* Email search */}
      <div className="history-search">
        <input
          type="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          placeholder="Enter your email to find orders"
          onKeyDown={e => e.key === "Enter" && fetchOrders()}
        />
        <button className="find-btn" onClick={fetchOrders} disabled={loading}>
          {loading ? "Searching..." : "Find Orders"}
        </button>
      </div>

      {error && <p className="history-error">{error}</p>}

      {searched && !loading && orders.length === 0 && !error && (
        <p className="history-empty">No orders found for this email.</p>
      )}

      <div className="history-list">
        {orders.map(order => (
          <div key={order.id} className="history-card">
            <div className="history-card-info">
              <p className="history-order-id">#{order.id}</p>
              <p className="history-meta">Payment: <span>{order.payment_method?.toUpperCase()}</span></p>
            </div>
            <div className="history-card-right">
              <p className="history-total">₹{Number(order.total).toFixed(2)}</p>
              <button className="view-btn" onClick={() => handleViewDetails(order.id)}>
                View Details
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* MODAL */}
      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>

            <div className="modal-header">
              <h3>Order Details</h3>
              <button className="modal-close" onClick={closeModal}>✕</button>
            </div>

            {modalLoading ? (
              <p className="modal-loading">Loading...</p>
            ) : selectedOrder ? (
              <>
                <div className="modal-section">
                  <h4>Delivery Info</h4>
                  {/* FIX: use correct DB column names — backend stores as 'name', 'email' etc */}
                  <p><span>Name</span><strong>{selectedOrder.name}</strong></p>
                  <p><span>Email</span><strong>{selectedOrder.email}</strong></p>
                  <p><span>Phone</span><strong>{selectedOrder.phone}</strong></p>
                  <p>
                    <span>Address</span>
                    <strong>
                      {selectedOrder.address}, {selectedOrder.city}, {selectedOrder.state} — {selectedOrder.pincode}
                    </strong>
                  </p>
                </div>

                <div className="modal-section">
                  <h4>Payment</h4>
                  <p><span>Method</span><strong>{selectedOrder.payment_method?.toUpperCase()}</strong></p>
                  <p><span>Subtotal</span><strong>₹{Number(selectedOrder.subtotal).toFixed(2)}</strong></p>
                  <p><span>Tax</span><strong>₹{Number(selectedOrder.tax).toFixed(2)}</strong></p>
                  <p><span>Shipping</span><strong>{selectedOrder.shipping == 0 ? "Free" : `₹${Number(selectedOrder.shipping).toFixed(2)}`}</strong></p>
                  <p className="modal-total-row"><span>Total</span><strong>₹{Number(selectedOrder.total).toFixed(2)}</strong></p>
                </div>

                <div className="modal-section">
                  <h4>Items ({orderItems.length})</h4>
                  {orderItems.length === 0 ? (
                    <p>No items found</p>
                  ) : (
                    <div className="modal-items">
                      {orderItems.map(item => (
                        <div key={item.id} className="modal-item">
                          <img src={item.image} alt={item.title} />
                          <div className="modal-item-info">
                            <p>{item.title}</p>
                            <p className="modal-item-price">₹{item.price} × {item.quantity} = ₹{(item.price * item.quantity).toFixed(2)}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <p className="modal-loading">Could not load order details.</p>
            )}

          </div>
        </div>
      )}
      <div>
        <button className="back-btn" onClick={() => window.history.back()}>Go Back</button>
      </div>
    </div>
  )
}
