import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import axios from "axios";
import MyOrders from "./pages/MyOrders";
import {
  Search,
  ShoppingBag,
  Heart,
  Menu,
  Sparkles,
  ArrowRight,
  Star,
  UserRound,
  X,
} from "lucide-react";
import "./index.css";
import { Link } from "react-router-dom";

const API_URL = "http://localhost:5000/api/products";

const categories = [
  { name: "Face", detail: "Foundation, concealer & more", icon: "✧" },
  { name: "Eyes", detail: "Mascara, liners & palettes", icon: "◉" },
  { name: "Lips", detail: "Lipsticks, gloss & tints", icon: "♡" },
  { name: "Skincare", detail: "Cleanse, hydrate & glow", icon: "❋" },
  { name: "Cheeks", detail: "Blush, bronzer & highlight", icon: "✿" },
  { name: "Nails", detail: "Polish & nail essentials", icon: "✦" },
  { name: "Fragrance", detail: "Scents for every mood", icon: "♧" },
  { name: "Tools", detail: "Brushes & beauty tools", icon: "✧" },
  { name: "Haircare", detail: "Care, style & shine", icon: "〰" },
  { name: "Bath & Body", detail: "Everyday body care", icon: "❀" },
];

const formatPrice = (price) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(price) || 0);

function App() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [cart, setCart] = useState(() => {
  try {
    return JSON.parse(localStorage.getItem("glowmatch-cart") || "[]");
  } catch {
    return [];
  }
});
 const [wishlist, setWishlist] = useState(() => {
  try {
    const saved = JSON.parse(
      localStorage.getItem("glowmatch-wishlist") || "[]"
    );
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
});
  const [activeCategory, setActiveCategory] = useState("All");
  const [menuOpen, setMenuOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const navigate = useNavigate();
  // Load products from the Express API
  async function loadProducts() {
    setLoading(true);
    setError("");

    try {
      const response = await axios.get(API_URL);
      setProducts(response.data);
    } catch (err) {
      console.error("Failed to load products:", err);
      setError(
        "Unable to load products. Please check that the backend is running."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
  }, []);

  // Search and category filtering
  const filteredProducts = products.filter((product) => {
    const searchText = `${product.name || ""} ${
      product.brand || ""
    } ${product.category || ""}`.toLowerCase();

    const matchesSearch = searchText.includes(search.toLowerCase());

    const matchesCategory =
      activeCategory === "All" ||
      product.category?.toLowerCase() === activeCategory.toLowerCase();

    return matchesSearch && matchesCategory;
  });

  
function addToCart(product) {
  try {
    const savedCart = JSON.parse(
      localStorage.getItem("glowmatch-cart") || "[]"
    );

    const currentCart = Array.isArray(savedCart) ? savedCart : [];
    const existingItem = currentCart.find(
      (item) => item._id === product._id
    );

    let updatedCart;

    if (existingItem) {
      const currentQuantity = Number(existingItem.quantity) || 1;
      const stock = Number(product.stock) || 0;

      updatedCart = currentCart.map((item) =>
        item._id === product._id
          ? {
              ...item,
              quantity:
                stock > 0
                  ? Math.min(stock, currentQuantity + 1)
                  : currentQuantity + 1,
            }
          : item
      );
    } else {
      updatedCart = [
        ...currentCart,
        { ...product, quantity: 1 },
      ];
    }

    localStorage.setItem(
      "glowmatch-cart",
      JSON.stringify(updatedCart)
    );

    setCart(updatedCart);
    setNotice(`${product.name} added to your bag.`);
  } catch (error) {
    console.error("Could not update the cart:", error);
    setNotice("Unable to update your bag. Please try again.");
  }

  setTimeout(() => setNotice(""), 2500);
}


  
function toggleWishlist(product) {
  if (!product?._id) {
    setNotice("Unable to update wishlist. Product details are missing.");
    return;
  }

  const exists = wishlist.some(
    (item) => String(item._id) === String(product._id)
  );

  const updatedWishlist = exists
    ? wishlist.filter(
        (item) => String(item._id) !== String(product._id)
      )
    : [...wishlist, product];

  try {
    localStorage.setItem(
      "glowmatch-wishlist",
      JSON.stringify(updatedWishlist)
    );

    setWishlist(updatedWishlist);
    setNotice(
      exists
        ? `${product.name} removed from your wishlist.`
        : `${product.name} added to your wishlist.`
    );
  } catch (error) {
    console.error("Could not update wishlist:", error);
    setNotice("Unable to update your wishlist. Please try again.");
  }

  setTimeout(() => setNotice(""), 2500);
}


  function chooseCategory(name) {
    setActiveCategory(name);
    document.getElementById("products")?.scrollIntoView({
      behavior: "smooth",
    });
  }

  return (
    <div className="app-shell">
      <div className="announcement">
        <Sparkles size={14} />
        YOUR BEAUTY, YOUR WAY — DISCOVER YOUR GLOW
        <Sparkles size={14} />
      </div>

      <header className="site-header">
        <button
          className="icon-button mobile-menu"
          aria-label="Toggle menu"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <X /> : <Menu />}
        </button>

        <a className="brand" href="#home">
          glow<span>match</span>
          <small>YOUR PERSONAL BEAUTY EDIT</small>
        </a>

        <nav className={menuOpen ? "main-nav nav-open" : "main-nav"}>
          <a href="#home" onClick={() => setMenuOpen(false)}>
            Home
          </a>
          <a href="#categories" onClick={() => setMenuOpen(false)}>
            Categories
          </a>
          <a href="#products" onClick={() => setMenuOpen(false)}>
            Shop
          </a>
          <a href="#beauty-ai" onClick={() => setMenuOpen(false)}>
            AI Beauty Assistant
          </a>
        </nav>

        <div className="header-actions">
          <label className="search-box">
            <Search size={18} />
            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                document.getElementById("products")?.scrollIntoView({
                  behavior: "smooth",
                });
              }}
              placeholder="Find your beauty..."
              aria-label="Search products"
            />
          </label>

          

<Link
  to="/wishlist"
  className="icon-button"
  aria-label="Open wishlist"
>
  <Heart />
  <span className="count">{wishlist.length}</span>
</Link>



          <button
            className="icon-button"
            aria-label="Shopping bag"
            onClick={() => navigate("/cart")}
          >
            <ShoppingBag />
            <span className="count">{cart.length}</span>
          </button>

          <button
            className="icon-button account-button"
            aria-label="My account"
            onClick={() =>
  navigate(
    localStorage.getItem("glowmatch-customer-token")
      ? "/account"
      : "/login"
  )
}
          >
            <UserRound />
          </button>
        </div>
      </header>

      {notice && (
        <div className="notice" role="status">
          {notice}
          <button
            aria-label="Dismiss message"
            onClick={() => setNotice("")}
          >
            <X size={16} />
          </button>
        </div>
      )}

      <main>
        <section className="hero" id="home">
          <img
            className="hero-image"
            src="https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=1800&q=90"
            alt="Beauty and makeup collection"
          />
          <div className="hero-overlay" />

          <div className="hero-content">
            <span className="eyebrow light-eyebrow">
              <Sparkles size={15} /> MEET YOUR NEW BEAUTY RITUAL
            </span>

            <h1>
              Beauty that
              <br />
              feels like <em>you.</em>
            </h1>

            <p>
              Discover your signature look with handpicked
              beauty essentials and personalized recommendations.
            </p>

            <div className="hero-buttons">
              <a href="#products" className="button button-light">
                Explore the collection <ArrowRight size={17} />
              </a>

              <a href="#beauty-ai" className="hero-text-link">
                Find your glow <Sparkles size={16} />
              </a>
            </div>

            <div className="hero-note">
              <span className="hero-note-icon">
                <Star size={16} />
              </span>
              A little self-love, delivered daily.
            </div>
          </div>

          <div className="hero-caption">
            THE ART OF EVERYDAY BEAUTY · EST. 2026
          </div>
        </section>

        <section className="trust-strip">
          <div>
            <Sparkles size={19} />
            <span>Curated beauty essentials</span>
          </div>
          <div>
            <Heart size={19} />
            <span>Made for your preferences</span>
          </div>
          <div>
            <Star size={19} />
            <span>Your glow, your rules</span>
          </div>
        </section>

        <section className="section category-section" id="categories">
          <div className="section-heading">
            <div>
              <span className="eyebrow">YOUR BEAUTY UNIVERSE</span>
              <h2>
                Explore your <em>favorites.</em>
              </h2>
              <p>Everything you love, all in one beautiful place.</p>
            </div>

            <a href="#products" className="underlined-link">
              Shop all <ArrowRight size={16} />
            </a>
          </div>

          <div className="category-grid">
            {categories.map((category, index) => (
              <button
                key={category.name}
                className="category-card"
                onClick={() => chooseCategory(category.name)}
              >
                <span className={`category-art art-${index + 1}`}>
                  <span>{category.icon}</span>
                </span>
                <span className="category-name">{category.name}</span>
                <span className="category-detail">
                  {category.detail}
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="section products-section" id="products">
          <div className="section-heading">
            <div>
              <span className="eyebrow">THE GLOW EDIT</span>
              <h2>
                Little luxuries, <em>big love.</em>
              </h2>
              <p>Beauty picks to make every day feel special.</p>
            </div>
          </div>

          <div className="product-filters">
            {["All", "Lips", "Skincare", "Eyes"].map((category) => (
              <button
                key={category}
                onClick={() => setActiveCategory(category)}
                className={
                  activeCategory === category ? "filter active" : "filter"
                }
              >
                {category}
              </button>
            ))}
          </div>

          {/* Loading message */}
          {loading && (
            <p className="demo-note" role="status">
              Loading GlowMatch products...
            </p>
          )}

          {/* Error message */}
          {!loading && error && (
            <div className="empty-products" role="alert">
              <h3>Unable to load products</h3>
              <p>{error}</p>
              <button
                className="button button-dark"
                onClick={loadProducts}
              >
                Try again
              </button>
            </div>
          )}

          {/* Empty database message */}
          {!loading && !error && products.length === 0 && (
            <div className="empty-products">
              <ShoppingBag size={28} />
              <h3>No products available yet</h3>
              <p>Add cosmetics products to your GlowMatch database.</p>
            </div>
          )}

          {/* Product grid */}
          {!loading && !error && products.length > 0 && (
            <div className="product-grid">
              {filteredProducts.map((product) => (
                <article className="product-card" key={product._id}>
                  <div className="product-image-wrap">
                    

<img
  src={product.image || "/glowmatch-placeholder.svg"}
  alt={product.name || "GlowMatch product"}
  loading="lazy"
  onError={(e) => {
    e.currentTarget.onerror = null;
    e.currentTarget.src = "/glowmatch-placeholder.svg";
  }}
/>



                    {product.tag && (
                      <span className="product-tag">{product.tag}</span>
                    )}

                    <button
                      className={`wishlist-button ${
                       wishlist.some(
  (item) => String(item._id) === String(product._id)
)
  ? "wishlisted"
  : ""
                      }`}
                      aria-label={`Toggle wishlist for ${product.name}`}
                      onClick={() => toggleWishlist(product)}
                    >
                      <Heart
                        size={18}
                        fill={
                          wishlist.some(
  (item) => String(item._id) === String(product._id)
)
  ? "currentColor"
  : "none"
                        }
                      />
                    </button>
                  </div>

                  <div className="product-info">
                    <span className="product-brand">
                      {product.brand || "GlowMatch"}
                    </span>

                    <h3>{product.name}</h3>

<div className="product-bottom">
  <span className="product-price">
    {formatPrice(product.price)}
  </span>

  <button
    className="add-button"
    onClick={() => addToCart(product)}
    aria-label={`Add ${product.name} to bag`}
  >
    <ShoppingBag size={16} /> Add
  </button>
</div>

<button
  type="button"
  className="button button-light view-details-button"
  onClick={() => navigate(`/products/${product._id}`)}
>
  View Details <ArrowRight size={16} />
</button>

                  </div>
                </article>
              ))}

              {/* No matching search/category results */}
              {filteredProducts.length === 0 && (
                <div className="empty-products">
                  <Search size={28} />
                  <h3>No products found</h3>
                  <p>
                    Try another search or choose a different category.
                  </p>
                  <button
                    className="button button-dark"
                    onClick={() => {
                      setSearch("");
                      setActiveCategory("All");
                    }}
                  >
                    Show all products
                  </button>
                </div>
              )}
            </div>
          )}

          <p className="demo-note">
            Products are loaded from your GlowMatch MongoDB database.
          </p>
        </section>

        <section className="beauty-banner" id="beauty-ai">
          <div className="beauty-banner-icon">
            <Sparkles size={27} />
          </div>

          <div className="beauty-banner-copy">
            <span className="eyebrow">
              YOUR PERSONAL BEAUTY ASSISTANT
            </span>
            <h2>
              Not sure what suits you? <em>Let's find out.</em>
            </h2>
            <p>
              Your beauty profile, your preferences, your budget.
              Meet a more personal way to discover makeup.
            </p>
          </div>

          {/* <button
            className="button button-dark"
            onClick={() =>
              setNotice(
                "The AI Beauty Assistant will be built in a later module."
              )
            }
          >
            Discover my look <ArrowRight size={17} />
          </button> */}
          <button
           className="button button-dark"
            onClick={() => navigate("/beauty-profile")}
            >
              Discover my look <ArrowRight size={17} />
            </button>
        </section>
      </main>

      <footer className="site-footer">
        <a className="brand footer-brand" href="#home">
          glow<span>match</span>
          <small>YOUR PERSONAL BEAUTY EDIT</small>
        </a>
        <p>Find what makes you glow.</p>
        <span>© 2026 GlowMatch · Beauty, uniquely yours.</span>
      </footer>
    </div>
  );
}

export default App;
