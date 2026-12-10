
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Heart, ShoppingBag, Trash2 } from "lucide-react";
import "../index.css";

const WISHLIST_KEY = "glowmatch-wishlist";
const CART_KEY = "glowmatch-cart";

const formatPrice = (price) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(price) || 0);

function readWishlist() {
  try {
    const data = JSON.parse(
      localStorage.getItem(WISHLIST_KEY) || "[]"
    );
    if (!Array.isArray(data)) return [];

    const unique = new Map();

    data.forEach((product) => {
      if (product?._id) unique.set(String(product._id), product);
    });

    return Array.from(unique.values());
  } catch {
    return [];
  }
}

export default function Wishlist() {
  const [wishlist, setWishlist] = useState(readWishlist);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
    } catch (error) {
      console.error("Could not save wishlist:", error);
      setNotice("Unable to save your wishlist in this browser.");
    }
  }, [wishlist]);

  function removeItem(id) {
    setWishlist((current) =>
      current.filter((product) => String(product._id) !== String(id))
    );
    setNotice("Product removed from your wishlist.");
  }

  function addToCart(product) {
    try {
      const saved = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
      const cart = Array.isArray(saved) ? saved : [];

      const existing = cart.find(
        (item) => String(item._id) === String(product._id)
      );

      const stock = Number(product.stock);
      const hasValidStock = Number.isSafeInteger(stock) && stock >= 0;

      if (hasValidStock && stock === 0) {
        setNotice("This product is currently out of stock.");
        return;
      }

      if (existing) {
        const quantity = Number(existing.quantity) || 1;

        if (hasValidStock && quantity >= stock) {
          setNotice("You have already added the available stock to your cart.");
          return;
        }

        existing.quantity = quantity + 1;
      } else {
        cart.push({ ...product, quantity: 1 });
      }

      localStorage.setItem(CART_KEY, JSON.stringify(cart));
      setNotice("Product added to your cart.");
    } catch (error) {
      console.error("Could not update cart:", error);
      setNotice("Unable to update your cart. Please try again.");
    }
  }

  return (
    <main className="wishlist-page">
      <header className="wishlist-heading">
        <span className="eyebrow">YOUR BEAUTY EDIT</span>
        <h1>My Wishlist</h1>
        <p>Your beauty favorites, all in one place.</p>
      </header>

      {notice && (
        <p className="wishlist-notice" role="status">
          {notice}
        </p>
      )}

      {wishlist.length === 0 ? (
        <section className="wishlist-empty">
          <Heart size={48} strokeWidth={1.3} />
          <h2>Your wishlist is waiting for a little love</h2>
          <p>Save your favorite beauty products here.</p>
          <Link to="/products" className="button wishlist-primary-button">
            Discover Products
          </Link>
        </section>
      ) : (
        <section className="wishlist-grid" aria-label="Wishlist products">
          {wishlist.map((product) => (
            <article className="wishlist-card" key={product._id}>
              <Link to={`/products/${product._id}`}>
                <img
                  src={
                    product.image ||
                    "https://placehold.co/300x340/f8e6eb/7d4b5b?text=GlowMatch"
                  }
                  alt={product.name || "GlowMatch product"}
                  onError={(event) => {
                    event.currentTarget.onerror = null;
                    event.currentTarget.src =
                      "https://placehold.co/300x340/f8e6eb/7d4b5b?text=GlowMatch";
                  }}
                />
              </Link>

              <div className="wishlist-card-info">
                <span>{product.brand || "GlowMatch"}</span>
                <h2>
                  <Link to={`/products/${product._id}`}>
                    {product.name}
                  </Link>
                </h2>
                <p>{formatPrice(product.price)}</p>

                <button
                  type="button"
                  className="wishlist-primary-button"
                  onClick={() => addToCart(product)}
                >
                  <ShoppingBag size={16} />
                  Add to Cart
                </button>

                <button
                  type="button"
                  className="wishlist-remove-button"
                  onClick={() => removeItem(product._id)}
                >
                  <Trash2 size={15} />
                  Remove from Wishlist
                </button>
              </div>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
