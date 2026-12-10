
import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import axios from "axios";

export default function ProtectedAdminRoute() {
  const [checking, setChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    let active = true;

    async function verifyAdmin() {
      const token = localStorage.getItem("glowmatch-admin-token");

      if (!token) {
        if (active) setChecking(false);
        return;
      }

      try {
        const response = await axios.get(
          "http://localhost:5000/api/admin-auth/me",
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        if (active && response.data.admin?.role === "admin") {
          axios.defaults.headers.common.Authorization = `Bearer ${token}`;
          setAuthenticated(true);
        }
      } catch {
        localStorage.removeItem("glowmatch-admin-token");
        delete axios.defaults.headers.common.Authorization;
      } finally {
        if (active) setChecking(false);
      }
    }

    verifyAdmin();

    return () => {
      active = false;
    };
  }, []);

  if (checking) {
    return (
      <div className="admin-auth-loading">
        Verifying administrator access...
      </div>
    );
  }

  return authenticated ? (
    <Outlet />
  ) : (
    <Navigate to="/admin/login" replace />
  );
}
