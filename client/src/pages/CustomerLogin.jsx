
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { loginCustomer, saveCustomerToken } from "../api/customerAuth";
import "./customer-auth.css";

export default function CustomerLogin() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await loginCustomer({
        email: email.trim().toLowerCase(),
        password,
      });

      const token = response.data?.token;

      if (!token) {
        setError("Login response did not contain a token. Please try again.");
        return;
      }

      saveCustomerToken(token);
      navigate("/account", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to log in right now. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="customer-auth-page">
      <section className="customer-auth-card">
        <div className="customer-auth-brand">GlowMatch</div>
        <p className="customer-auth-eyebrow">WELCOME BACK</p>
        <h1>Log in to your account</h1>
        <p className="customer-auth-subtitle">
          Your beauty favorites are waiting for you.
        </p>

        {error && (
          <div className="customer-auth-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <label htmlFor="login-email">Email address</label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <label htmlFor="login-password">Password</label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />

          <button
            className="customer-auth-submit"
            type="submit"
            disabled={loading}
          >
            {loading ? "Logging in..." : "Log in"}
          </button>
        </form>

        <p className="customer-auth-footer">
          Don't have an account? <Link to="/register">Create one</Link>
        </p>

        <Link className="customer-auth-home" to="/">
          ← Back to GlowMatch
        </Link>
      </section>
    </main>
  );
}
