
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import { Sparkles, ShieldCheck, Eye, EyeOff } from "lucide-react";
import "./admin.css";

export default function AdminLogin() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await axios.post(
        "http://localhost:5000/api/admin-auth/login",
        { email, password }
      );

      const { token, admin } = response.data;

      if (!token || admin?.role !== "admin") {
        throw new Error("Invalid administrator response.");
      }

      localStorage.setItem("glowmatch-admin-token", token);

      axios.defaults.headers.common.Authorization = `Bearer ${token}`;

      navigate("/admin", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to log in. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="admin-login-page">
      <section className="admin-login-card">
        <Link to="/" className="admin-login-brand">
          <span className="admin-login-logo">
            <Sparkles size={25} />
          </span>
          <span>
            <strong>GlowMatch</strong>
            <small>BEAUTY, MATCHED TO YOU</small>
          </span>
        </Link>

        <div className="admin-login-icon">
          <ShieldCheck size={28} />
        </div>

        <h1>Welcome back</h1>
        <p className="admin-login-subtitle">
          Sign in to manage your GlowMatch store.
        </p>

        <form onSubmit={handleSubmit} className="admin-login-form">
          <label htmlFor="admin-email">Admin email</label>
          <input
            id="admin-email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="username"
            required
          />

          <label htmlFor="admin-password">Password</label>
          <div className="admin-password-wrapper">
            <input
              id="admin-password"
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
            />
            <button
              type="button"
              className="admin-password-toggle"
              onClick={() => setShowPassword((current) => !current)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>

          {error && (
            <p className="admin-login-error" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="admin-login-submit"
            disabled={loading}
          >
            {loading ? "Signing in..." : "Sign in to dashboard"}
          </button>
        </form>

        <p className="admin-login-footer">
          Authorized administrators only.
        </p>
      </section>
    </main>
  );
}
