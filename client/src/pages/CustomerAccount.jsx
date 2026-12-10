
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  clearCustomerToken,
  getCustomerProfile,
} from "../api/customerAuth";
import "./customer-auth.css";

export default function CustomerAccount() {
  const navigate = useNavigate();
  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      if (!localStorage.getItem("glowmatch-customer-token")) {
        navigate("/login", { replace: true });
        return;
      }

      try {
        const response = await getCustomerProfile();

        if (active) {
          setCustomer(response.data?.customer || null);

          if (!response.data?.customer) {
            setError("Your profile could not be loaded.");
          }
        }
      } catch (err) {
        if (!active) return;

        if (err.response?.status === 401) {
          clearCustomerToken();
          navigate("/login", { replace: true });
          return;
        }

        setError(
          err.response?.data?.message ||
            "Unable to load your profile. Please try again."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, [navigate]);

  function handleLogout() {
    clearCustomerToken();
    navigate("/login", { replace: true });
  }

  if (loading) {
    return (
      <main className="customer-auth-page">
        <section className="customer-auth-card">
          <p>Loading your account...</p>
        </section>
      </main>
    );
  }

  return (
    <main className="customer-auth-page">
      <section className="customer-auth-card customer-account-card">
        <div className="customer-auth-brand">GlowMatch</div>
        <p className="customer-auth-eyebrow">YOUR ACCOUNT</p>
        <h1>Hello, {customer?.name || "Beauty Lover"}!</h1>
        <p className="customer-auth-subtitle">
          Welcome to your GlowMatch account.
        </p>

        {error && (
          <div className="customer-auth-error" role="alert">
            {error}
          </div>
        )}

        {customer && (
          <div className="customer-account-details">
            <div>
              <span>Name</span>
              <strong>{customer.name}</strong>
            </div>
            <div>
              <span>Email</span>
              <strong>{customer.email}</strong>
            </div>
          </div>
        )}

        <Link
  className="customer-auth-submit customer-auth-link-button"
  to="/my-orders"
>
  My Orders
</Link>

<Link
  className="customer-auth-submit customer-auth-link-button"
  to="/beauty-profile"
>
  My Beauty Profile
</Link>


        <Link className="customer-auth-submit customer-auth-link-button" to="/">
          Continue shopping
        </Link>

        <button
          className="customer-auth-logout"
          type="button"
          onClick={handleLogout}
        >
          Log out
        </button>
      </section>
    </main>
  );
}
