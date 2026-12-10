
import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import {
  ShoppingCart,
  CheckCircle,
  Package,
} from "lucide-react";
import "./makeup-kit.css";

const API_URL = "http://localhost:5000";
const CART_KEY = "glowmatch-cart";

const formatPrice = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

function readCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function MakeupKit() {
  const [kit, setKit] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    const loadKit = async () => {
      try {
        const token = localStorage.getItem("glowmatch-customer-token");

        if (!token) {
          setError("Please log in to generate your makeup kit.");
          return;
        }

        const response = await axios.get(
          `${API_URL}/api/recommendations/kit`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = response.data;
        setKit(data);

        const items = Array.isArray(data.items) ? data.items : [];

        // Select all recommended products initially.
        setSelectedIds(
          items
            .filter((item) => item.product?._id)
            .map((item) => String(item.product._id))
        );
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Unable to load your makeup kit."
        );
      } finally {
        setLoading(false);
      }
    };

    loadKit();
  }, []);

  const selectedItems = useMemo(() => {
    if (!kit?.items) return [];

    return kit.items.filter((item) =>
      selectedIds.includes(String(item.product?._id))
    );
  }, [kit, selectedIds]);

  const selectedTotal = selectedItems.reduce(
    (sum, item) => sum + (Number(item.product.price) || 0),
    0
  );

  function toggleProduct(productId) {
    setMessage("");

    const id = String(productId);

    setSelectedIds((current) =>
      current.includes(id)
        ? current.filter((itemId) => itemId !== id)
        : [...current, id]
    );
  }

  function removeProduct(productId) {
    setSelectedIds((current) =>
      current.filter((id) => id !== String(productId))
    );
    setMessage("");
  }

  function addSelectedToCart() {
    setMessage("");
    setAdding(true);

    try {
      if (selectedItems.length === 0) {
        setMessage("Please select at least one product.");
        return;
      }

      const cart = readCart();
      const updatedCart = [...cart];

      // Validate all selected products before changing the cart.
      for (const item of selectedItems) {
        const product = item.product;
        const id = String(product._id);
        const stock = Number(product.stock);

        if (
          Number.isSafeInteger(stock) &&
          stock <= 0
        ) {
          setMessage(`${product.name} is currently out of stock.`);
          return;
        }

        const existingIndex = updatedCart.findIndex(
          (cartItem) => String(cartItem._id) === id
        );

        if (existingIndex !== -1) {
          const existingItem = updatedCart[existingIndex];
          const currentQuantity = Number(existingItem.quantity) || 1;
          const nextQuantity = currentQuantity + 1;

          if (
            Number.isSafeInteger(stock) &&
            nextQuantity > stock
          ) {
            setMessage(
              `Only ${stock} unit(s) of ${product.name} are available.`
            );
            return;
          }

          updatedCart[existingIndex] = {
            ...existingItem,
            quantity: nextQuantity,
            stock: Number.isSafeInteger(stock) ? stock : existingItem.stock,
          };
        } else {
          updatedCart.push({
            ...product,
            _id: id,
            price: Number(product.price),
            quantity: 1,
            stock: Number.isSafeInteger(stock) ? stock : null,
          });
        }
      }

      localStorage.setItem(CART_KEY, JSON.stringify(updatedCart));

      setMessage(
        `${selectedItems.length} product(s) successfully added to your shopping bag!`
      );
    } catch (err) {
      console.error("Could not add makeup kit to cart:", err);
      setMessage("Unable to update your cart. Please try again.");
    } finally {
      setAdding(false);
    }
  }

  if (loading) {
    return <div className="kit-message">Creating your beauty kit...</div>;
  }

  if (error) {
    return (
      <div className="kit-message">
        <p>{error}</p>
        <Link to="/beauty-profile">Go to Beauty Profile</Link>
      </div>
    );
  }

  if (!kit || !Array.isArray(kit.items) || kit.items.length === 0) {
    return (
      <div className="kit-message">
        <h2>Your makeup kit could not be created</h2>
        <p>{kit?.message || "No suitable products were found."}</p>
        <Link to="/beauty-profile">Update Beauty Profile</Link>
      </div>
    );
  }

  return (
    <main className="makeup-kit-page">
      <section className="kit-heading">
        <p className="kit-eyebrow">GLOWMATCH BEAUTY ASSISTANT</p>
        <h1>Your Personalized Makeup Kit</h1>
        <p>
          A collection selected using your beauty preferences and budget.
        </p>
      </section>

      <section className="kit-summary">
        <div>
          <span>Recommended Kit Price</span>
          <strong>{formatPrice(kit.total)}</strong>
        </div>

        <div>
          <span>Your Budget</span>
          <strong>{formatPrice(kit.budget)}</strong>
        </div>

        <div>
          <span>Selected Products Total</span>
          <strong>{formatPrice(selectedTotal)}</strong>
        </div>

        <div>
          <span>Products Selected</span>
          <strong>{selectedItems.length}</strong>
        </div>
      </section>

      <section className="kit-selection-summary">
        <div>
          <h2>Customize Your Kit</h2>
          <p>
            Select the products you want to purchase. You can remove
            products or change your selection anytime.
          </p>
        </div>

        <strong>{formatPrice(selectedTotal)}</strong>
      </section>

      {message && (
        <div
          className="kit-cart-message"
          role="status"
          aria-live="polite"
        >
          {message}
          {message.includes("successfully") && (
            <Link to="/cart">View Shopping Bag</Link>
          )}
        </div>
      )}

      <section className="kit-products">
        <h2>Recommended Products</h2>

        <div className="kit-grid">
          {kit.items.map((item) => {
            const product = item.product;
            const productId = String(product._id);
            const isSelected = selectedIds.includes(productId);
            const outOfStock =
              Number.isSafeInteger(Number(product.stock)) &&
              Number(product.stock) <= 0;

            return (
              <article
                className={`kit-card ${isSelected ? "kit-card-selected" : ""}`}
                key={productId}
              >
                <div className="kit-image">
                  {product.image ? (
                    <img
                      src={product.image}
                      alt={product.name}
                    />
                  ) : (
                    <div className="kit-no-image">
                      No image available
                    </div>
                  )}
                </div>

                <div className="kit-card-content">
                  <span className="kit-category">
                    {product.category}
                  </span>

                  <h3>{product.name}</h3>

                  <p className="kit-brand">
                    {product.brand || "GlowMatch"}
                  </p>

                  <strong className="kit-price">
                    {formatPrice(product.price)}
                  </strong>

                  <div className="kit-match">
                    Recommendation score: {item.score}%
                  </div>

                  <div className="kit-reasons">
                    <strong>Why we selected it:</strong>
                    {item.reasons?.length ? (
                      <ul>
                        {item.reasons.map((reason, index) => (
                          <li key={index}>{reason}</li>
                        ))}
                      </ul>
                    ) : (
                      <p>
                        Selected based on your available preferences.
                      </p>
                    )}
                  </div>

                  <label className="kit-select-option">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      disabled={outOfStock}
                      onChange={() => toggleProduct(productId)}
                    />
                    <span>
                      {outOfStock
                        ? "Out of stock"
                        : isSelected
                          ? "Selected for my kit"
                          : "Add to my selection"}
                    </span>
                  </label>

                  {isSelected && (
                    <button
                      type="button"
                      className="kit-remove-button"
                      onClick={() => removeProduct(productId)}
                    >
                      Remove from kit
                    </button>
                  )}

                  <Link
                    className="kit-view-link"
                    to={`/products/${productId}`}
                  >
                    View Product
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="kit-add-section">
        <div>
          <Package size={22} />
          <div>
            <strong>Your selected beauty kit</strong>
            <p>
              {selectedItems.length} product(s) · {formatPrice(selectedTotal)}
            </p>
          </div>
        </div>

        <button
          type="button"
          className="kit-add-cart-button"
          onClick={addSelectedToCart}
          disabled={adding || selectedItems.length === 0}
        >
          <ShoppingCart size={18} />
          {adding ? "Adding..." : "Add Selected to Cart"}
        </button>
      </section>

      {kit.missingCategories?.length > 0 && (
        <section className="kit-missing">
          <h3>Categories not included</h3>
          <p>
            We could not find a suitable in-stock product within your
            remaining budget for:
          </p>
          <p>{kit.missingCategories.join(", ")}</p>
        </section>
      )}

      <div className="kit-actions">
        <Link to="/recommendations">View More Recommendations</Link>
        <Link to="/beauty-profile">Update Beauty Profile</Link>
      </div>
    </main>
  );
}

export default MakeupKit;
