
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import axios from "axios";
import "../index.css";
import {
  ArrowLeft,
  ShoppingBag,
  Star,
  Send,
} from "lucide-react";
import ProductPreview from "../components/ProductPreview";

const API_URL = "http://localhost:5000/api/products";

const formatPrice = (price) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(price || 0);

export default function ProductDetails() {
  const { id } = useParams();

  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);

  const [myOrders, setMyOrders] = useState([]);
  const [selectedOrderId, setSelectedOrderId] = useState("");

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");

  const [reviewMessage, setReviewMessage] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  // Fetch product
  useEffect(() => {
    let cancelled = false;

    async function fetchProduct() {
      setLoading(true);
      setError("");

      try {
        const response = await axios.get(`${API_URL}/${id}`);

        if (!cancelled) {
          setProduct(response.data);
          setQuantity(1);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.status === 404
              ? "This product could not be found."
              : "Unable to load this product. Please check your connection."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchProduct();

    return () => {
      cancelled = true;
    };
  }, [id]);

  // Fetch reviews and customer orders
  useEffect(() => {
    if (!product?._id) return;

    let cancelled = false;

    async function loadReviews() {
      try {
        const response = await axios.get(
          `http://localhost:5000/api/reviews/product/${product._id}`
        );

        if (!cancelled) {
          setReviews(response.data.reviews || []);
          setAverageRating(response.data.averageRating || 0);
          setTotalReviews(response.data.totalReviews || 0);
        }
      } catch (error) {
        console.error("Could not load reviews:", error);
      }
    }

    async function loadCustomerOrders() {
      const token = localStorage.getItem(
        "glowmatch-customer-token"
      );

      if (!token) return;

      try {
        const response = await axios.get(
          "http://localhost:5000/api/orders/my-orders",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!cancelled) {
          setMyOrders(
            Array.isArray(response.data) ? response.data : []
          );
        }
      } catch (error) {
        console.error("Could not load customer orders:", error);
      }
    }

    loadReviews();
    loadCustomerOrders();

    return () => {
      cancelled = true;
    };
  }, [product?._id]);

  // Submit review
  const handleSubmitReview = async (event) => {
    event.preventDefault();

    setReviewMessage("");
    setReviewError("");

    const token = localStorage.getItem(
      "glowmatch-customer-token"
    );

    if (!token) {
      setReviewError("Please log in to submit a review.");
      return;
    }

    if (!selectedOrderId) {
      setReviewError("Please select your delivered order.");
      return;
    }

    if (reviewComment.trim().length < 5) {
      setReviewError(
        "Your review must contain at least 5 characters."
      );
      return;
    }

    try {
      setSubmittingReview(true);

      const response = await axios.post(
        "http://localhost:5000/api/reviews",
        {
          productId: product._id,
          orderId: selectedOrderId,
          rating: reviewRating,
          title: reviewTitle,
          comment: reviewComment,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setReviewMessage(
        response.data.message ||
          "Your review was submitted and is awaiting approval."
      );

      setReviewTitle("");
      setReviewComment("");
      setReviewRating(5);
      setSelectedOrderId("");
    } catch (error) {
      setReviewError(
        error.response?.data?.message ||
          "Unable to submit your review. Please try again."
      );
    } finally {
      setSubmittingReview(false);
    }
  };

  // Loading state
  if (loading) {
    return (
      <main className="detail-message">
        Loading product...
      </main>
    );
  }

  // Error state
  if (error || !product) {
    return (
      <main className="detail-message">
        <h2>Product unavailable</h2>
        <p>{error || "This product could not be found."}</p>

        <Link className="button button-light" to="/">
          <ArrowLeft size={16} />
          Back to GlowMatch
        </Link>
      </main>
    );
  }

  const stock = Number(product.stock) || 0;

  // Only delivered orders qualify for reviews
  const eligibleOrders = myOrders.filter((order) => {
    if (order.status !== "Delivered") return false;

    return order.items?.some(
      (item) =>
        String(item.productId) === String(product._id)
    );
  });

  return (
    <main className="product-detail-page">
      <Link to="/" className="detail-back-link">
        <ArrowLeft size={17} />
        Continue shopping
      </Link>

      {/* Product details */}
      <section className="product-detail-layout">
        <div className="detail-image-panel">
          <img
            src={
              product.image ||
              "https://placehold.co/700x800/f8e6eb/7d4b5b?text=GlowMatch"
            }
            alt={product.name}
            className="detail-product-image"
            onError={(event) => {
              event.currentTarget.onerror = null;
              event.currentTarget.src =
                "https://placehold.co/700x800/f8e6eb/7d4b5b?text=GlowMatch";
            }}
          />
        </div>

        <div className="detail-product-info">
          <p className="detail-eyebrow">
            {product.brand || "GlowMatch"}
          </p>

          <h1>{product.name}</h1>

          <div className="detail-rating">
            <Star size={17} fill="currentColor" />
            <span>
              {Number(product.rating || 0).toFixed(1)} / 5
            </span>
          </div>

          <p className="detail-price">
            {formatPrice(product.price)}
          </p>

          <p className="detail-description">
            {product.description ||
              "Discover your next beauty essential with GlowMatch."}
          </p>

          <p className="detail-category">
            Category: <strong>{product.category}</strong>
          </p>

          <p
            className={
              stock > 0
                ? "detail-stock"
                : "detail-out-of-stock"
            }
          >
            {stock > 0
              ? `${stock} available in stock`
              : "Out of stock"}
          </p>

          {/* Quantity */}
          <div className="detail-quantity">
            <span>Quantity</span>

            <div className="quantity-controls">
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={quantity <= 1}
                onClick={() =>
                  setQuantity((q) => Math.max(1, q - 1))
                }
              >
                −
              </button>

              <span>{quantity}</span>

              <button
                type="button"
                aria-label="Increase quantity"
                disabled={quantity >= stock}
                onClick={() =>
                  setQuantity((q) => Math.min(stock, q + 1))
                }
              >
                +
              </button>
            </div>
          </div>

          {/* Add to Cart */}
          <button
            type="button"
            className="button detail-cart-button"
            disabled={stock < 1}
            onClick={() => {
              const cartItem = {
                ...product,
                quantity,
              };

              const existingCart = JSON.parse(
                localStorage.getItem("glowmatch-cart") || "[]"
              );

              const existingItem = existingCart.find(
                (item) => item._id === product._id
              );

              let updatedCart;

              if (existingItem) {
                updatedCart = existingCart.map((item) =>
                  item._id === product._id
                    ? {
                        ...item,
                        quantity: Math.min(
                          stock,
                          item.quantity + quantity
                        ),
                      }
                    : item
                );
              } else {
                updatedCart = [...existingCart, cartItem];
              }

              localStorage.setItem(
                "glowmatch-cart",
                JSON.stringify(updatedCart)
              );

              alert("Product added to your cart!");
            }}
          >
            <ShoppingBag size={18} />
            {stock > 0 ? "Add to Cart" : "Out of Stock"}
          </button>

          <p className="detail-note">
            Beauty essentials, chosen for you.
          </p>
        </div>
      </section>

      {/* Product-specific virtual try-on */}
      {product.previewEnabled === true && (
        <section className="product-try-on-section">
          <ProductPreview product={product} />
        </section>
      )}

      {/* Customer reviews */}
      <section className="product-reviews-section">
        <div className="reviews-heading">
          <h2>Customer Reviews</h2>

          <div className="reviews-summary">
            <Star size={20} fill="currentColor" />
            <strong>{averageRating.toFixed(1)} / 5</strong>
            <span>({totalReviews} reviews)</span>
          </div>
        </div>

        <div className="review-list">
          {reviews.length === 0 ? (
            <p className="no-reviews">
              No approved reviews yet. Be the first to share your
              experience!
            </p>
          ) : (
            reviews.map((review) => (
              <article className="review-card" key={review._id}>
                <div className="review-card-heading">
                  <strong>
                    {review.customer?.name || "GlowMatch Customer"}
                  </strong>

                  <span className="review-stars">
                    {"★".repeat(review.rating)}
                    {"☆".repeat(5 - review.rating)}
                  </span>
                </div>

                {review.title && <h3>{review.title}</h3>}

                <p>{review.comment}</p>

                <small>
                  {new Date(review.createdAt).toLocaleDateString(
                    "en-IN"
                  )}
                </small>
              </article>
            ))
          )}
        </div>

        {/* Write a review */}
        <div className="write-review-panel">
          <h2>Write a Review</h2>

          {localStorage.getItem("glowmatch-customer-token") ? (
            eligibleOrders.length > 0 ? (
              <form onSubmit={handleSubmitReview}>
                <label htmlFor="review-order">
                  Select Delivered Order
                </label>

                <select
                  id="review-order"
                  value={selectedOrderId}
                  onChange={(event) =>
                    setSelectedOrderId(event.target.value)
                  }
                  required
                >
                  <option value="">Choose your order</option>

                  {eligibleOrders.map((order) => (
                    <option key={order._id} value={order._id}>
                      {order.orderNumber} —{" "}
                      {new Date(order.createdAt).toLocaleDateString(
                        "en-IN"
                      )}
                    </option>
                  ))}
                </select>

                <label>Your Rating</label>

                <div className="review-rating-selector">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      aria-label={`Rate ${star} out of 5`}
                      onClick={() => setReviewRating(star)}
                      className={
                        star <= reviewRating ? "selected" : ""
                      }
                    >
                      ★
                    </button>
                  ))}
                </div>

                <label htmlFor="review-title">
                  Review Title (Optional)
                </label>

                <input
                  id="review-title"
                  type="text"
                  maxLength={100}
                  value={reviewTitle}
                  onChange={(event) =>
                    setReviewTitle(event.target.value)
                  }
                  placeholder="Give your review a title"
                />

                <label htmlFor="review-comment">
                  Your Review
                </label>

                <textarea
                  id="review-comment"
                  value={reviewComment}
                  onChange={(event) =>
                    setReviewComment(event.target.value)
                  }
                  minLength={5}
                  maxLength={1000}
                  rows={4}
                  placeholder="Share your experience with this product..."
                  required
                />

                {reviewError && (
                  <p className="review-error">{reviewError}</p>
                )}

                {reviewMessage && (
                  <p className="review-success">{reviewMessage}</p>
                )}

                <button
                  type="submit"
                  className="button review-submit-button"
                  disabled={submittingReview}
                >
                  <Send size={16} />
                  {submittingReview
                    ? "Submitting..."
                    : "Submit Review"}
                </button>
              </form>
            ) : (
              <p className="no-reviews">
                You can review this product after it has been
                delivered in one of your orders.
              </p>
            )
          ) : (
            <p className="no-reviews">
              Please{" "}
              <Link to="/login">log in</Link>{" "}
              to write a review.
            </p>
          )}

          {reviewMessage && eligibleOrders.length > 0 && (
            <p className="review-success">{reviewMessage}</p>
          )}
        </div>
      </section>
    </main>
  );
}
