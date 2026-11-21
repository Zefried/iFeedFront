import { useContext } from "react";
import { AuthContext } from "../../Context/AuthContextValue";
import { LayoutDashboard, Shield, User, ArrowRight } from "lucide-react";

export const DashboardHome = () => {
  const auth = useContext(AuthContext);
  const user = auth?.user;

  return (
    <div style={{ padding: "28px 24px", maxWidth: "1200px", margin: "0 auto" }}>
      {/* Welcome Hero */}
      <div
        className="mono-card"
        style={{
          padding: "32px",
          marginBottom: "24px",
          borderRadius: "16px",
          background: "linear-gradient(135deg, rgba(59, 130, 246, 0.08) 0%, rgba(147, 51, 234, 0.05) 100%)",
          border: "1px solid var(--mono-border)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "8px" }}>
          <LayoutDashboard size={24} style={{ color: "var(--mono-accent, #3b82f6)" }} />
          <h1 style={{ fontSize: "24px", fontWeight: "700", color: "var(--mono-text-primary)", margin: 0 }}>
            Welcome back{user?.name ? `, ${user.name}` : ""}
          </h1>
        </div>
        <p style={{ fontSize: "14px", color: "var(--mono-text-muted)", margin: "4px 0 0 0", maxWidth: "600px", lineHeight: "1.6" }}>
          Your clean application core is ready. You have a full authenticated dashboard shell with role-based routing, modular navigation, and API infrastructure.
        </p>
      </div>

      {/* Overview Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "20px" }}>
        <div className="mono-card" style={{ padding: "24px", borderRadius: "12px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px" }}>
            <Shield size={20} style={{ color: "#10b981" }} />
            <h3 style={{ fontSize: "16px", fontWeight: "600", margin: 0 }}>Active Role</h3>
          </div>
          <p style={{ fontSize: "13px", color: "var(--mono-text-muted)", margin: "0 0 12px 0" }}>
            Currently authenticated as:
          </p>
          <span className="mono-pill" style={{ textTransform: "uppercase", fontWeight: "600" }}>
            {user?.role || "User"}
          </span>
        </div>

        <div className="mono-card" style={{ padding: "24px", borderRadius: "12px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px" }}>
            <User size={20} style={{ color: "#3b82f6" }} />
            <h3 style={{ fontSize: "16px", fontWeight: "600", margin: 0 }}>User Account</h3>
          </div>
          <p style={{ fontSize: "13px", color: "var(--mono-text-muted)", margin: "0 0 6px 0" }}>
            Email: {user?.email || "N/A"}
          </p>
          <p style={{ fontSize: "13px", color: "var(--mono-text-muted)", margin: 0 }}>
            Session: Active
          </p>
        </div>

        <div className="mono-card" style={{ padding: "24px", borderRadius: "12px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px" }}>
            <ArrowRight size={20} style={{ color: "#8b5cf6" }} />
            <h3 style={{ fontSize: "16px", fontWeight: "600", margin: 0 }}>Next Steps</h3>
          </div>
          <p style={{ fontSize: "13px", color: "var(--mono-text-muted)", margin: 0, lineHeight: "1.5" }}>
            Add your domain pages in <code>src/Pages/</code> and register your menu items in <code>src/config/navigation.tsx</code>.
          </p>
        </div>
      </div>
    </div>
  );
};

export default DashboardHome;
