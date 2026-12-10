
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import "../index.css";

const CART_KEY = "glowmatch-cart";
const FALLBACK_IMAGE =
  "https://placehold.co/160x180/f8e6eb/7d4b5b?text=GlowMatch";

const formatPrice = (price) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number.isFinite(Number(price)) ? Number(price) : 0);

function normalizeCartItem(item) {
  if (!item || typeof item !== "object" || !item._id) {
    return null;
  }

  const price = Number(item.price);
  const stock = Number(item.stock);
  const rawQuantity = Number(item.quantity);

  // Invalid prices must not be presented as valid product prices.
  if (!Number.isFinite(price) || price < 0) {
    return null;
  }

  const hasStock = Number.isSafeInteger(stock) && stock >= 0;
  const quantity = Number.isSafeInteger(rawQuantity)
    ? rawQuantity
    : 1;

  return {
    ...item,
    price,
    stock: hasStock ? stock : null,
    quantity: Math.max(1, quantity),
  };
}

function readCart() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(CART_KEY) || "[]"
    );

    if (!Array.isArray(saved)) return [];

    return saved.map(normalizeCartItem).filter(Boolean);
  } catch {
    return [];
  }
}

export default function Cart() {
  const navigate = useNavigate();
  const [cart, setCart] = useState(readCart);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch (error) {
      console.error("Could not save GlowMatch cart:", error);
    }
  }, [cart]);

  function updateQuantity(id, change) {
    setCart((current) =>
      current.map((item) => {
        if (item._id !== id) return item;

        const currentQuantity = item.quantity;
        const nextQuantity = currentQuantity + change;

        if (!Number.isSafeInteger(nextQuantity)) return item;
        if (nextQuantity < 1) return item;

        // Do not allow increasing beyond known stock.
        if (
          change > 0 &&
          Number.isSafeInteger(item.stock) &&
          nextQuantity > item.stock
        ) {
          return item;
        }

        // Stock zero means the product is unavailable.
        if (change > 0 && item.stock === 0) return item;

        return { ...item, quantity: nextQuantity };
      })
    );
  }

  function removeItem(id) {
    setCart((current) => current.filter((item) => item._id !== id));
  }

  const itemCount = cart.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const subtotal = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const hasUnavailableItems = cart.some(
    (item) => item.stock === 0 ||
      (Number.isSafeInteger(item.stock) && item.quantity > item.stock)
  );

  function proceedToCheckout() {
    if (cart.length === 0 || hasUnavailableItems) return;
    navigate("/checkout");
  }

  if (cart.length === 0) {
    return (
      <main className="cart-page">
        <div className="cart-empty">
          <ShoppingBag size={48} strokeWidth={1.3} />
          <h1>Your beauty bag is empty</h1>
          <p>Discover your next beauty favorite at GlowMatch.</p>
          <Link to="/" className="button cart-primary-button">
            Continue Shopping
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="cart-page">
      <Link to="/" className="cart-back-link">
        <ArrowLeft size={17} /> Continue shopping
      </Link>

      <header className="cart-heading">
        <span className="eyebrow">YOUR BEAUTY EDIT</span>
        <h1>Your Shopping Bag</h1>
        <p>{itemCount} item(s) in your bag</p>
      </header>

      <div className="cart-layout">
        <section className="cart-items" aria-label="Cart items">
          {cart.map((item) => (
            <article className="cart-item" key={item._id}>
              <img
                className="cart-item-image"
                src={item.image || FALLBACK_IMAGE}
                alt={item.name || "GlowMatch product"}
                onError={(event) => {
                  event.currentTarget.onerror = null;
                  event.currentTarget.src = FALLBACK_IMAGE;
                }}
              />

              <div className="cart-item-info">
                <span className="cart-item-brand">
                  {item.brand || "GlowMatch"}
                </span>
                <h2>{item.name || "Beauty product"}</h2>
                <p>{formatPrice(item.price)}</p>

                {item.stock === 0 && (
                  <p role="alert">Currently out of stock.</p>
                )}

                {Number.isSafeInteger(item.stock) &&
                  item.stock > 0 &&
                  item.quantity > item.stock && (
                    <p role="alert">
                      Only {item.stock} item(s) are available.
                    </p>
                  )}

                <div className="cart-item-actions">
                  <div className="cart-quantity">
                    <button
                      type="button"
                      aria-label={`Decrease ${item.name} quantity`}
                      disabled={item.quantity <= 1}
                      onClick={() => updateQuantity(item._id, -1)}
                    >
                      <Minus size={14} />
                    </button>

                    <span aria-live="polite">{item.quantity}</span>

                    <button
                      type="button"
                      aria-label={`Increase ${item.name} quantity`}
                      disabled={
                        item.stock === 0 ||
                        (Number.isSafeInteger(item.stock) &&
                          item.quantity >= item.stock)
                      }
                      onClick={() => updateQuantity(item._id, 1)}
                    >
                      <Plus size={14} />
                    </button>
                  </div>

                  <button
                    type="button"
                    className="cart-remove-button"
                    onClick={() => removeItem(item._id)}
                  >
                    <Trash2 size={15} /> Remove
                  </button>
                </div>
              </div>

              <strong className="cart-line-total">
                {formatPrice(item.price * item.quantity)}
              </strong>
            </article>
          ))}
        </section>

        <aside className="cart-summary">
          <h2>Order Summary</h2>

          <div className="cart-summary-row">
            <span>Subtotal</span>
            <span>{formatPrice(subtotal)}</span>
          </div>

          <div className="cart-summary-row">
            <span>Shipping</span>
            <span>Calculated at checkout</span>
          </div>

          <div className="cart-summary-total">
            <span>Estimated total</span>
            <strong>{formatPrice(subtotal)}</strong>
          </div>

          {hasUnavailableItems && (
            <p role="alert">
              Remove unavailable products or adjust quantities before
              checking out.
            </p>
          )}

          <button
            type="button"
            className="cart-primary-button"
            disabled={hasUnavailableItems}
            onClick={proceedToCheckout}
          >
            Proceed to Checkout
          </button>

          <p className="cart-summary-note">
            Final prices and stock availability are verified at checkout.
          </p>
        </aside>
      </div>
    </main>
  );
}
