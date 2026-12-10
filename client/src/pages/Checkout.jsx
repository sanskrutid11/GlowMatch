
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { ArrowLeft, CheckCircle2, ShoppingBag } from "lucide-react";
import "../index.css";

const CART_KEY = "glowmatch-cart";
const API_URL = "http://localhost:5000/api";

const initialForm = {
  name: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  postalCode: "",
};

function readCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function formatPrice(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

// Load Razorpay Checkout script.
function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const existingScript = document.querySelector(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );

    if (existingScript) {
      existingScript.addEventListener("load", () => resolve(true), {
        once: true,
      });
      existingScript.addEventListener("error", () => resolve(false), {
        once: true,
      });
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;

    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);

    document.body.appendChild(script);
  });
}

export default function Checkout() {
  const [cart, setCart] = useState(readCart);
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [orderNumber, setOrderNumber] = useState("");
  const [confirmedPaymentMethod, setConfirmedPaymentMethod] = useState("");
  const [confirmedPaymentStatus, setConfirmedPaymentStatus] = useState("");
  const [confirmedPaymentReference, setConfirmedPaymentReference] =
    useState("");

  // Coupon states
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState("");
  const [couponMessage, setCouponMessage] = useState("");

  // Razorpay or Cash on Delivery
  const [paymentMethod, setPaymentMethod] = useState("razorpay");

  // Prevent duplicate verification calls.
  const verificationStarted = useRef(false);

  useEffect(() => {
    setCart(readCart());
  }, []);

  const subtotal = useMemo(
    () =>
      cart.reduce(
        (sum, item) =>
          sum +
          (Number(item.price) || 0) *
            (Number(item.quantity) || 1),
        0
      ),
    [cart]
  );

  const discount = appliedCoupon
    ? Number(appliedCoupon.discount) || 0
    : 0;

  const finalTotal = Math.max(0, subtotal - discount);

  function getAuthConfig() {
    const customerToken = localStorage.getItem(
      "glowmatch-customer-token"
    );

    return customerToken
      ? {
          headers: {
            Authorization: `Bearer ${customerToken}`,
          },
        }
      : {};
  }

  function getCustomerDetails() {
    return {
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
      city: form.city.trim(),
      state: form.state.trim(),
      postalCode: form.postalCode.trim(),
    };
  }

  function getCartItems() {
    return cart.map((item) => ({
      productId: item._id,
      quantity: Number(item.quantity) || 1,
    }));
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleApplyCoupon() {
    setCouponError("");
    setCouponMessage("");

    const code = couponInput.trim().toUpperCase();

    if (!code) {
      setCouponError("Please enter a coupon code.");
      return;
    }

    if (subtotal <= 0) {
      setCouponError("Your order subtotal must be greater than zero.");
      return;
    }

    setCouponLoading(true);

    try {
      const response = await axios.post(
        `${API_URL}/coupons/validate`,
        {
          code,
          orderAmount: subtotal,
        }
      );

      const discountAmount = Number(response.data.discount);

      if (
        !Number.isFinite(discountAmount) ||
        discountAmount <= 0 ||
        discountAmount > subtotal
      ) {
        throw new Error("The server returned an invalid discount.");
      }

      setAppliedCoupon({
        code,
        discount: discountAmount,
      });

      setCouponInput(code);
      setCouponMessage(`Coupon ${code} applied successfully!`);
    } catch (err) {
      setAppliedCoupon(null);

      setCouponError(
        err.response?.data?.message ||
          err.message ||
          "Unable to apply this coupon."
      );
    } finally {
      setCouponLoading(false);
    }
  }

  function handleRemoveCoupon() {
    setAppliedCoupon(null);
    setCouponInput("");
    setCouponError("");
    setCouponMessage("");
  }

  function showOrderConfirmation(order, method, reference = "") {
    setOrderNumber(
      order.orderNumber ||
        order._id ||
        "Confirmed"
    );

    setConfirmedPaymentMethod(method);

    setConfirmedPaymentStatus(
      order.paymentStatus ||
        (method === "cod" ? "Pending" : "Paid")
    );

    setConfirmedPaymentReference(
      reference ||
        order.razorpayPaymentId ||
        order.paymentReference ||
        ""
    );

    localStorage.removeItem(CART_KEY);
    setCart([]);
  }

  // Existing Cash on Delivery order flow.
  async function placeCashOnDeliveryOrder() {
    const response = await axios.post(
      `${API_URL}/orders`,
      {
        customer: getCustomerDetails(),
        items: getCartItems(),
        couponCode: appliedCoupon?.code || "",
        paymentMethod: "cod",
        paymentOutcome: "success",
      },
      getAuthConfig()
    );

    const createdOrder = response.data.order || response.data;

    showOrderConfirmation(createdOrder, "cod");
  }

  // Razorpay Test Mode checkout.
  async function startRazorpayPayment() {
    const scriptLoaded = await loadRazorpayScript();

    if (!scriptLoaded || !window.Razorpay) {
      throw new Error(
        "Unable to load Razorpay Checkout. Please check your internet connection and try again."
      );
    }

    // Ask the backend to calculate the amount and create a Razorpay order.
    const createResponse = await axios.post(
      `${API_URL}/payments/create-order`,
      {
        customer: getCustomerDetails(),
        items: getCartItems(),
        couponCode: appliedCoupon?.code || "",
      },
      getAuthConfig()
    );

    const razorpayOrder = createResponse.data;

    if (
      !razorpayOrder.success ||
      !razorpayOrder.keyId ||
      !razorpayOrder.razorpayOrderId ||
      !razorpayOrder.amount
    ) {
      throw new Error(
        "The payment order could not be created. Please try again."
      );
    }

    verificationStarted.current = false;

    const options = {
      key: razorpayOrder.keyId,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency || "INR",
      name: "GlowMatch",
      description: "Cosmetics and beauty products",
      order_id: razorpayOrder.razorpayOrderId,

      prefill: {
        name: form.name.trim(),
        email: form.email.trim(),
        contact: form.phone.trim(),
      },

      notes: {
        deliveryCity: form.city.trim(),
      },

      theme: {
        color: "#e879a9",
      },

      // Razorpay calls this only after its checkout succeeds.
      handler: async function (paymentResponse) {
        if (verificationStarted.current) return;

        verificationStarted.current = true;

        try {
          const verifyResponse = await axios.post(
            `${API_URL}/payments/verify`,
            {
              razorpay_order_id:
                paymentResponse.razorpay_order_id,
              razorpay_payment_id:
                paymentResponse.razorpay_payment_id,
              razorpay_signature:
                paymentResponse.razorpay_signature,
            },
            getAuthConfig()
          );

          if (
            !verifyResponse.data.success ||
            !verifyResponse.data.order
          ) {
            throw new Error(
              "Payment verification did not return a confirmed order."
            );
          }

          showOrderConfirmation(
            verifyResponse.data.order,
            "razorpay",
            paymentResponse.razorpay_payment_id
          );

          setError("");
        } catch (err) {
          console.error("Payment verification failed:", err);

          setError(
            err.response?.data?.message ||
              "Payment may have succeeded, but order confirmation could not be completed. Please do not make another payment. Contact the store with your Razorpay payment ID: " +
                paymentResponse.razorpay_payment_id
          );
        } finally {
          setLoading(false);
        }
      },

      modal: {
        ondismiss: function () {
          if (!verificationStarted.current) {
            setLoading(false);
            setError(
              "Payment window closed. Your order has not been confirmed."
            );
          }
        },
      },
    };

    const razorpayInstance = new window.Razorpay(options);

    razorpayInstance.on("payment.failed", function (response) {
      if (verificationStarted.current) return;

      setLoading(false);

      setError(
        response.error?.description ||
          "Payment failed. Your order has not been placed. Please try again."
      );
    });

    razorpayInstance.open();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (cart.length === 0) {
      setError("Your bag is empty. Add products before checkout.");
      return;
    }

    if (
      !form.name.trim() ||
      !form.email.trim() ||
      !form.phone.trim() ||
      !form.address.trim() ||
      !form.city.trim() ||
      !form.state.trim() ||
      !form.postalCode.trim()
    ) {
      setError("Please complete all delivery details.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    if (finalTotal <= 0) {
      setError("Your order total must be greater than zero.");
      return;
    }

    setLoading(true);

    try {
      if (paymentMethod === "cod") {
        await placeCashOnDeliveryOrder();
      } else if (paymentMethod === "razorpay") {
        await startRazorpayPayment();
      } else {
        throw new Error("Please select a valid payment method.");
      }
    } catch (err) {
      console.error("Checkout failed:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to continue checkout. Please try again."
      );

      setLoading(false);
    }
  }

  function getPaymentMethodLabel(method) {
    switch (method) {
      case "razorpay":
        return "Razorpay";
      case "cod":
        return "Cash on Delivery";
      default:
        return method || "Not available";
    }
  }

  if (orderNumber) {
    return (
      <main className="checkout-page">
        <section className="checkout-success">
          <CheckCircle2 size={54} />

          <p className="checkout-eyebrow">ORDER CONFIRMED</p>

          <h1>Thank you for shopping with GlowMatch!</h1>

          <p>Your order has been submitted successfully.</p>

          <p className="checkout-order-number">
            Order number: <strong>{orderNumber}</strong>
          </p>

          <div className="checkout-payment-confirmation">
            <p>
              Payment method:{" "}
              <strong>
                {getPaymentMethodLabel(confirmedPaymentMethod)}
              </strong>
            </p>

            <p>
              Payment status:{" "}
              <strong>{confirmedPaymentStatus}</strong>
            </p>

            {confirmedPaymentReference && (
              <p>
                Payment reference:{" "}
                <strong>{confirmedPaymentReference}</strong>
              </p>
            )}
          </div>

          <Link to="/" className="checkout-button">
            Continue Shopping
          </Link>
        </section>
      </main>
    );
  }

  if (cart.length === 0) {
    return (
      <main className="checkout-page">
        <section className="checkout-empty">
          <ShoppingBag size={42} />
          <h1>Your bag is empty</h1>
          <p>Add some beauty favourites before checking out.</p>

          <Link to="/" className="checkout-button">
            Explore Products
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="checkout-page">
      <div className="checkout-container">
        <Link to="/cart" className="checkout-back">
          <ArrowLeft size={17} /> Back to bag
        </Link>

        <header className="checkout-header">
          <p className="checkout-eyebrow">ALMOST YOURS</p>
          <h1>Checkout</h1>
          <p>Complete your details to place your order.</p>
        </header>

        {error && (
          <div className="checkout-error" role="alert">
            {error}
          </div>
        )}

        <div className="checkout-layout">
          <form className="checkout-form" onSubmit={handleSubmit}>
            <section className="checkout-section">
              <h2>Contact information</h2>

              <label htmlFor="name">Full name</label>
              <input
                id="name"
                name="name"
                value={form.name}
                onChange={handleChange}
                autoComplete="name"
                required
              />

              <div className="checkout-two-columns">
                <div>
                  <label htmlFor="email">Email address</label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleChange}
                    autoComplete="email"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="phone">Phone number</label>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    value={form.phone}
                    onChange={handleChange}
                    autoComplete="tel"
                    pattern="[0-9+() -]{7,20}"
                    title="Enter a valid phone number."
                    required
                  />
                </div>
              </div>
            </section>

            <section className="checkout-section">
              <h2>Delivery address</h2>

              <label htmlFor="address">Street address</label>
              <textarea
                id="address"
                name="address"
                value={form.address}
                onChange={handleChange}
                autoComplete="street-address"
                rows="3"
                required
              />

              <div className="checkout-two-columns">
                <div>
                  <label htmlFor="city">City</label>
                  <input
                    id="city"
                    name="city"
                    value={form.city}
                    onChange={handleChange}
                    autoComplete="address-level2"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="state">State</label>
                  <input
                    id="state"
                    name="state"
                    value={form.state}
                    onChange={handleChange}
                    autoComplete="address-level1"
                    required
                  />
                </div>
              </div>

              <label htmlFor="postalCode">PIN / Postal code</label>
              <input
                id="postalCode"
                name="postalCode"
                value={form.postalCode}
                onChange={handleChange}
                autoComplete="postal-code"
                inputMode="numeric"
                pattern="[0-9A-Za-z -]{4,10}"
                required
              />
            </section>

            <section className="checkout-section payment-section">
              <h2>Payment method</h2>

              <label className="payment-option">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="razorpay"
                  checked={paymentMethod === "razorpay"}
                  onChange={(event) =>
                    setPaymentMethod(event.target.value)
                  }
                />
                <span>Pay Online with Razorpay</span>
              </label>

              <p className="checkout-note">
                Secure online payment using Razorpay. Test Mode is enabled;
                no real money will be deducted.
              </p>

              <label className="payment-option">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="cod"
                  checked={paymentMethod === "cod"}
                  onChange={(event) =>
                    setPaymentMethod(event.target.value)
                  }
                />
                <span>Cash on Delivery</span>
              </label>
            </section>

            <button
              type="submit"
              className="checkout-button checkout-submit"
              disabled={loading}
            >
              {loading
                ? "Please wait..."
                : paymentMethod === "razorpay"
                  ? `Pay with Razorpay · ${formatPrice(finalTotal)}`
                  : `Place COD Order · ${formatPrice(finalTotal)}`}
            </button>

            <p className="checkout-note">
              Online payments are processed through Razorpay Test Mode.
              Cash on Delivery is payable upon delivery.
            </p>
          </form>

          <aside className="checkout-summary">
            <h2>Your order</h2>

            <div className="checkout-coupon">
              <h3>Have a coupon?</h3>

              <div className="checkout-coupon-input">
                <input
                  type="text"
                  placeholder="Enter coupon code"
                  value={couponInput}
                  onChange={(event) => {
                    setCouponInput(event.target.value.toUpperCase());
                    setCouponError("");
                    setCouponMessage("");
                  }}
                  disabled={couponLoading || Boolean(appliedCoupon)}
                />

                {appliedCoupon ? (
                  <button
                    type="button"
                    onClick={handleRemoveCoupon}
                  >
                    Remove
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    disabled={couponLoading}
                  >
                    {couponLoading ? "Checking..." : "Apply"}
                  </button>
                )}
              </div>

              {couponError && (
                <p className="checkout-coupon-error" role="alert">
                  {couponError}
                </p>
              )}

              {couponMessage && (
                <p className="checkout-coupon-success">
                  {couponMessage}
                </p>
              )}
            </div>

            <div className="checkout-items">
              {cart.map((item) => (
                <div className="checkout-item" key={item._id}>
                  <img
                    src={item.image}
                    alt={item.name}
                    onError={(event) => {
                      event.currentTarget.style.visibility = "hidden";
                    }}
                  />

                  <div className="checkout-item-info">
                    <strong>{item.name}</strong>
                    <span>Qty: {Number(item.quantity) || 1}</span>
                    <span>{formatPrice(item.price)}</span>
                  </div>

                  <strong>
                    {formatPrice(
                      (Number(item.price) || 0) *
                        (Number(item.quantity) || 1)
                    )}
                  </strong>
                </div>
              ))}
            </div>

            <div className="checkout-total-row">
              <span>Subtotal</span>
              <span>{formatPrice(subtotal)}</span>
            </div>

            {appliedCoupon && (
              <div className="checkout-total-row checkout-discount-row">
                <span>Coupon ({appliedCoupon.code})</span>
                <span>-{formatPrice(discount)}</span>
              </div>
            )}

            <div className="checkout-total-row">
              <span>Delivery</span>
              <span>Free</span>
            </div>

            <div className="checkout-total-row checkout-grand-total">
              <strong>Total</strong>
              <strong>{formatPrice(finalTotal)}</strong>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
