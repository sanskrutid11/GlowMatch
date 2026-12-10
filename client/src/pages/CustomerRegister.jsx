
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { registerCustomer, saveCustomerToken } from "../api/customerAuth";
import "./customer-auth.css";

export default function CustomerRegister() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function handleChange(event) {
    setForm((previous) => ({
      ...previous,
      [event.target.name]: event.target.value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const name = form.name.trim();
    const email = form.email.trim().toLowerCase();

    if (name.length < 2) {
      setError("Name must contain at least 2 characters.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (form.password.length < 8 || form.password.length > 72) {
      setError("Password must contain between 8 and 72 characters.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await registerCustomer({
        name,
        email,
        password: form.password,
      });

      const token = response.data?.token;

      if (!token) {
        setError("Registration succeeded without a login token. Please log in.");
        return;
      }

      saveCustomerToken(token);
      navigate("/account", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to register right now. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="customer-auth-page">
      <section className="customer-auth-card">
        <div className="customer-auth-brand">GlowMatch</div>
        <p className="customer-auth-eyebrow">YOUR BEAUTY JOURNEY STARTS HERE</p>
        <h1>Create your account</h1>
        <p className="customer-auth-subtitle">
          Save your favorites and keep track of your orders.
        </p>

        {error && (
          <div className="customer-auth-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <label htmlFor="register-name">Full name</label>
          <input
            id="register-name"
            name="name"
            type="text"
            autoComplete="name"
            placeholder="Enter your full name"
            value={form.name}
            onChange={handleChange}
            minLength={2}
            maxLength={80}
            required
          />

          <label htmlFor="register-email">Email address</label>
          <input
            id="register-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={handleChange}
            maxLength={254}
            required
          />

          <label htmlFor="register-password">Password</label>
          <input
            id="register-password"
            name="password"
            type="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={form.password}
            onChange={handleChange}
            minLength={8}
            maxLength={72}
            required
          />

          <label htmlFor="register-confirm-password">Confirm password</label>
          <input
            id="register-confirm-password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            placeholder="Enter your password again"
            value={form.confirmPassword}
            onChange={handleChange}
            required
          />

          <button
            className="customer-auth-submit"
            type="submit"
            disabled={loading}
          >
            {loading ? "Creating account..." : "Create account"}
          </button>
        </form>

        <p className="customer-auth-footer">
          Already have an account? <Link to="/login">Log in</Link>
        </p>

        <Link className="customer-auth-home" to="/">
          ← Back to GlowMatch
        </Link>
      </section>
    </main>
  );
}
