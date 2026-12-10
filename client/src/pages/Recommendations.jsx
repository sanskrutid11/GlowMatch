import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  ArrowLeft,
  Sparkles,
  ShoppingBag,
  Heart,
  RefreshCw,
} from "lucide-react";

import "./recommendations.css";

const API =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

export default function Recommendations() {
  const navigate = useNavigate();

  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const token = localStorage.getItem(
    "glowmatch-customer-token"
  );

  async function loadRecommendations() {
    setLoading(true);
    setError("");
    setMessage("");

    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    try {
      const response = await axios.get(
        `${API}/api/recommendations`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setRecommendations(
        response.data.recommendations || []
      );

      if (!response.data.recommendations?.length) {
        setMessage(
          response.data.message ||
            "No matching products found."
        );
      }
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem("glowmatch-customer-token");
        navigate("/login", { replace: true });
        return;
      }

      setError(
        err.response?.data?.message ||
          "Unable to load recommendations."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRecommendations();
  }, []);

  return (
    <main className="recommendations-page">
      <header className="recommendations-header">
        <Link to="/beauty-profile" className="recommendations-back">
          <ArrowLeft size={17} />
          Beauty Profile
        </Link>

        <Link to="/" className="recommendations-logo">
          glow<span>match</span>
        </Link>
      </header>

      <section className="recommendations-intro">
        <div className="recommendations-icon">
          <Sparkles size={24} />
        </div>

        <p>MADE FOR YOUR BEAUTY</p>

        <h1>
          Your Personalized <em>Glow</em>
        </h1>

        <span>
          Discover products selected using your Beauty Profile
          and the products available in GlowMatch.
        </span>

        <button
          type="button"
          className="recommendations-refresh"
          onClick={loadRecommendations}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh recommendations
        </button>
      </section>

      {loading && (
        <div className="recommendations-message">
          Finding products for your beauty preferences...
        </div>
      )}

      {error && (
        <div className="recommendations-error">
          {error}
        </div>
      )}

      {!loading && message && (
        <div className="recommendations-message">
          {message}
          <p>
            Try updating your budget or preferred categories
            in your Beauty Profile.
          </p>
          <Link to="/beauty-profile">
            Update Beauty Profile
          </Link>
        </div>
      )}

      {!loading && recommendations.length > 0 && (
        <section className="recommendations-grid">
          {recommendations.map((item) => {
            const product = item.product;

            return (
              <article
                className="recommendation-card"
                key={product._id}
              >
                <div className="recommendation-image">
                  {product.image ? (
                    <img
                      src={product.image}
                      alt={product.name}
                      onError={(event) => {
                        event.currentTarget.style.display = "none";
                      }}
                    />
                  ) : (
                    <div className="recommendation-no-image">
                      <ShoppingBag size={30} />
                    </div>
                  )}

                  <span className="recommendation-score">
                    {item.score}% match
                  </span>
                </div>

                <div className="recommendation-info">
                  <small>{product.category}</small>

                  <h3>{product.name}</h3>

                  <p className="recommendation-brand">
                    {product.brand || "GlowMatch"}
                  </p>

                  <div className="recommendation-price">
                    ₹{Number(product.price).toLocaleString("en-IN")}
                  </div>

                  <div className="recommendation-reasons">
                    <strong>
                      Why we recommend this
                    </strong>

                    <ul>
                      {item.reasons.map((reason, index) => (
                        <li key={index}>{reason}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="recommendation-actions">
                    <button
                      type="button"
                      onClick={() =>
                        navigate(`/products/${product._id}`)
                      }
                    >
                      <ShoppingBag size={16} />
                      View product
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}
       <div className="makeup-kit-link">
        <Link to="/makeup-kit">
          Generate My Complete Makeup Kit
        </Link>
      </div>
    </main>
  );
}