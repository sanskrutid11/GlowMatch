import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  ArrowLeft,
  Heart,
  Save,
  Sparkles,
} from "lucide-react";

import "./beauty-profile.css";
import BeautyImageUpload from "../components/BeautyImageUpload";
import BeautyAnalysis from "../components/BeautyAnalysis";
import VirtualMakeupPreview from "../components/VirtualMakeupPreview";
const API =
  import.meta.env.VITE_API_URL || "http://localhost:5000";
  
const categories = [
  "Face",
  "Eyes",
  "Lips",
  "Skincare",
  "Cheeks",
  "Nails",
  "Fragrance",
  "Tools",
  "Haircare",
  "Bath & Body",
];

const initialForm = {
  skinType: "Not sure",
  skinTone: "Not sure",
  undertone: "Not sure",
  makeupStyle: "Natural",
  preferredCategories: [],
  budget: 3000,
  notes: "",
};

export default function BeautyProfile() {
  const navigate = useNavigate();

  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const token = localStorage.getItem(
    "glowmatch-customer-token"
  );

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      if (!token) {
        navigate("/login", { replace: true });
        return;
      }

      try {
        const response = await axios.get(
          `${API}/api/beauty-profile`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (active && response.data.profile) {
          const saved = response.data.profile;

          setForm({
            skinType: saved.skinType || "Not sure",
            skinTone: saved.skinTone || "Not sure",
            undertone: saved.undertone || "Not sure",
            makeupStyle: saved.makeupStyle || "Natural",
            preferredCategories:
              saved.preferredCategories || [],
            budget: saved.budget ?? 3000,
            notes: saved.notes || "",
          });
        }
      } catch (err) {
        if (err.response?.status === 401) {
          localStorage.removeItem(
            "glowmatch-customer-token"
          );
          navigate("/login", { replace: true });
        } else if (active) {
          setError(
            err.response?.data?.message ||
              "Unable to load your profile."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, [navigate, token]);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function toggleCategory(category) {
    setForm((previous) => ({
      ...previous,

      preferredCategories:
        previous.preferredCategories.includes(category)
          ? previous.preferredCategories.filter(
              (item) => item !== category
            )
          : [...previous.preferredCategories, category],
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setSaving(true);
    setMessage("");
    setError("");

    try {
      const response = await axios.put(
        `${API}/api/beauty-profile`,
        {
          ...form,
          budget: Number(form.budget),
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setMessage(response.data.message);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to save your profile."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="beauty-profile-page">
        <div className="beauty-profile-card">
          Loading your beauty profile...
        </div>
      </main>
    );
  }

  return (
    <main className="beauty-profile-page">
      <div className="beauty-profile-topbar">
        <Link
          to="/account"
          className="beauty-back-link"
        >
          <ArrowLeft size={17} />
          My account
        </Link>

        <Link to="/" className="beauty-profile-logo">
          glow<span>match</span>
        </Link>
      </div>

      <section className="beauty-profile-card">
        <div className="beauty-profile-heading">
          <span className="beauty-profile-icon">
            <Sparkles size={22} />
          </span>

          <p className="beauty-profile-eyebrow">
            A LITTLE ABOUT YOUR GLOW
          </p>

          <h1>
            Your Beauty <em>Profile</em>
          </h1>

          <p>
            Tell us what makes you feel beautiful.
            We will use these preferences to personalize
            your product recommendations.
          </p>
        </div>

        {message && (
          <div className="beauty-profile-success">
            {message}
          </div>
        )}

        {error && (
          <div className="beauty-profile-error">
            {error}
          </div>
        )}

        <form
          className="beauty-profile-form"
          onSubmit={handleSubmit}
        >
          <div className="beauty-form-grid">
            <label className="beauty-field">
              Skin type

              <select
                name="skinType"
                value={form.skinType}
                onChange={handleChange}
              >
                {[
                  "Not sure",
                  "Oily",
                  "Dry",
                  "Combination",
                  "Normal",
                  "Sensitive",
                ].map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>

            <label className="beauty-field">
              Skin tone

              <select
                name="skinTone"
                value={form.skinTone}
                onChange={handleChange}
              >
                {[
                  "Not sure",
                  "Fair",
                  "Light",
                  "Medium",
                  "Tan",
                  "Deep",
                ].map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>

            <label className="beauty-field">
              Undertone

              <select
                name="undertone"
                value={form.undertone}
                onChange={handleChange}
              >
                {[
                  "Not sure",
                  "Warm",
                  "Cool",
                  "Neutral",
                ].map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>

            <label className="beauty-field">
              Makeup style

              <select
                name="makeupStyle"
                value={form.makeupStyle}
                onChange={handleChange}
              >
                {[
                  "Natural",
                  "Soft glam",
                  "Full glam",
                  "Minimal",
                  "Experimental",
                  "Not sure",
                ].map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="beauty-field-group">
            <strong>
              What would you like to explore?
            </strong>

            <p>
              Choose all the categories you are interested in.
            </p>

            <div className="beauty-category-options">
              {categories.map((category) => (
                <button
                  type="button"
                  key={category}
                  onClick={() => toggleCategory(category)}
                  className={
                    form.preferredCategories.includes(category)
                      ? "beauty-category-chip selected"
                      : "beauty-category-chip"
                  }
                >
                  {form.preferredCategories.includes(category) && (
                    <Heart size={13} fill="currentColor" />
                  )}

                  {category}
                </button>
              ))}
            </div>
          </div>

          <label className="beauty-field">
            Preferred budget (INR)

            <input
              type="number"
              name="budget"
              min="0"
              max="100000"
              step="100"
              value={form.budget}
              onChange={handleChange}
              required
            />

            <small>
              We will try to keep recommendations within this budget.
            </small>
          </label>

          <label className="beauty-field">
            Additional preferences

            <textarea
              name="notes"
              rows="4"
              maxLength="500"
              value={form.notes}
              onChange={handleChange}
              placeholder="For example: I prefer fragrance-free skincare..."
            />
          </label>

          <button
            className="beauty-profile-save"
            type="submit"
            disabled={saving}
          >
            <Save size={17} />

            {saving
              ? "Saving..."
              : "Save my beauty profile"}
          </button>
        </form>
        <BeautyImageUpload />
        <BeautyAnalysis />
        <VirtualMakeupPreview />
        <div style={{ marginTop: "25px", textAlign: "center" }}>
  <Link
    to="/recommendations"
    className="beauty-profile-save"
    style={{
      display: "inline-flex",
      width: "100%",
      alignItems: "center",
      justifyContent: "center",
      gap: "8px",
      textDecoration: "none",
    }}
  >
    <Sparkles size={17} />
    Get My Personalized Recommendations
  </Link>
</div>
      </section>
    </main>
  );
}