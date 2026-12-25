import { useContext } from "react";
import { AuthContext } from "../../Context/AuthContextValue";
import { User, Shield } from "lucide-react";

export const DashboardHome = () => {
  const auth = useContext(AuthContext);
  const user = auth?.user;

  return (
    <div className="md-page-wrap" style={{ maxWidth: "1200px", margin: "0 auto" }}>
      <div className="mono-card" style={{ padding: "32px", borderRadius: "16px", marginBottom: "24px" }}>
        <h1 style={{ fontSize: "22px", fontWeight: "700", margin: "0 0 8px 0" }}>
          Welcome back{user?.name ? `, ${user.name}` : ""}
        </h1>
        <p style={{ fontSize: "14px", color: "var(--mono-text-muted)", margin: 0 }}>
          Clean starter dashboard ready for your new app.
        </p>
      </div>

      <div className="mono-card" style={{ padding: "24px", borderRadius: "12px", maxWidth: "400px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px" }}>
          <User size={20} style={{ color: "#3b82f6" }} />
          <h3 style={{ fontSize: "16px", fontWeight: "600", margin: 0 }}>Account</h3>
        </div>
        <p style={{ fontSize: "13px", color: "var(--mono-text-muted)", margin: "0 0 8px 0" }}>
          Email: {user?.email || "N/A"}
        </p>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <Shield size={14} style={{ color: "var(--mono-text-muted)" }} />
          <span className="mono-pill">{user?.role || "user"}</span>
        </div>
      </div>
    </div>
  );
};

export default DashboardHome;
