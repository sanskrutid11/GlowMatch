
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Package,
  ArrowLeft,
  RefreshCw,
  Truck,
  CalendarDays,
  ExternalLink,
} from "lucide-react";
import { getMyOrders } from "../api/customerOrders";
import "./my-orders.css";

function formatPrice(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function formatDate(value) {
  if (!value) return "Date unavailable";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function statusClass(status) {
  return String(status || "Pending")
    .toLowerCase()
    .replace(/\s+/g, "-");
}

function getSafeTrackingUrl(value) {
  if (!value) return "";

  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}

function ShippingDetails({ order }) {
  const trackingUrl = getSafeTrackingUrl(order.trackingUrl);

  const hasShippingDetails =
    order.courierName ||
    order.trackingNumber ||
    trackingUrl ||
    order.estimatedDeliveryDate ||
    order.shippedAt ||
    order.deliveredAt;

  if (!hasShippingDetails) {
    return (
      <div className="my-order-shipping">
        <h3>
          <Truck size={18} />
          Shipping Details
        </h3>
        <p className="my-order-shipping-pending">
          Shipping details will appear here once your order is dispatched.
        </p>
      </div>
    );
  }

  return (
    <div className="my-order-shipping">
      <h3>
        <Truck size={18} />
        Shipping Details
      </h3>

      <div className="my-order-shipping-grid">
        {order.courierName && (
          <div>
            <span>Courier Partner</span>
            <strong>{order.courierName}</strong>
          </div>
        )}

        {order.trackingNumber && (
          <div>
            <span>Tracking Number</span>
            <strong>{order.trackingNumber}</strong>
          </div>
        )}

        {order.estimatedDeliveryDate && (
          <div>
            <span>Estimated Delivery</span>
            <strong>
              <CalendarDays size={15} />
              {formatDate(order.estimatedDeliveryDate)}
            </strong>
          </div>
        )}

        {order.shippedAt && (
          <div>
            <span>Shipped On</span>
            <strong>{formatDate(order.shippedAt)}</strong>
          </div>
        )}

        {order.deliveredAt && (
          <div>
            <span>Delivered On</span>
            <strong>{formatDate(order.deliveredAt)}</strong>
          </div>
        )}
      </div>

      {trackingUrl && (
        <a
          href={trackingUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="my-order-track-link"
        >
          Track Your Shipment
          <ExternalLink size={16} />
        </a>
      )}
    </div>
  );
}

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadOrders() {
    setLoading(true);
    setError("");

    try {
      const data = await getMyOrders();
      setOrders(data);
    } catch (err) {
      setError(
        err.response?.status === 401
          ? "Please log in again to view your orders."
          : err.message || "Could not load your orders."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrders();
  }, []);

  return (
    <main className="my-orders-page">
      <div className="my-orders-container">
        <Link to="/account" className="my-orders-back">
          <ArrowLeft size={17} />
          Back to My Account
        </Link>

        <header className="my-orders-header">
          <p className="my-orders-eyebrow">YOUR BEAUTY JOURNEY</p>
          <h1>My Orders</h1>
          <p>View your purchases and track their latest status.</p>
        </header>

        {loading && (
          <div className="my-orders-message">
            <RefreshCw size={22} className="my-orders-spinner" />
            <p>Loading your orders...</p>
          </div>
        )}

        {!loading && error && (
          <section className="my-orders-message">
            <p>{error}</p>
            <button onClick={loadOrders} className="my-orders-button">
              Try Again
            </button>
            <Link to="/login" className="my-orders-login">
              Go to Login
            </Link>
          </section>
        )}

        {!loading && !error && orders.length === 0 && (
          <section className="my-orders-empty">
            <Package size={46} />
            <h2>No orders yet</h2>
            <p>
              Your GlowMatch purchases will appear here after you
              place an order while logged in.
            </p>
            <Link to="/" className="my-orders-button">
              Explore Products
            </Link>
          </section>
        )}

        {!loading && !error && orders.length > 0 && (
          <>
            <p className="my-orders-count">
              {orders.length} {orders.length === 1 ? "order" : "orders"}
            </p>

            <div className="my-orders-list">
              {orders.map((order) => (
                <article className="my-order-card" key={order._id}>
                  <div className="my-order-top">
                    <div>
                      <span className="my-order-label">ORDER NUMBER</span>
                      <h2>{order.orderNumber}</h2>
                      <p>Placed on {formatDate(order.createdAt)}</p>
                    </div>

                    <span
                      className={`my-order-status ${statusClass(order.status)}`}
                    >
                      {order.status || "Pending"}
                    </span>
                  </div>

                  <div className="my-order-items">
                    {order.items?.map((item, index) => (
                      <div
                        className="my-order-item"
                        key={`${item.productId || item.name}-${index}`}
                      >
                        <div>
                          <strong>{item.name}</strong>
                          <span>Quantity: {item.quantity}</span>
                        </div>
                        <strong>
                          {formatPrice(
                            Number(item.price) * Number(item.quantity)
                          )}
                        </strong>
                      </div>
                    ))}
                  </div>

                  <div className="my-order-bottom">
                    <div>
                      <span>Total paid / due</span>
                      <strong>{formatPrice(order.total)}</strong>
                    </div>
                    <div className="my-order-tracking">
                      <span>Order status</span>
                      <strong>{order.status || "Pending"}</strong>
                    </div>
                  </div>

                  <ShippingDetails order={order} />
                </article>
              ))}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
