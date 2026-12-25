import { Bell, Moon, Sun, PanelLeft, LogOut, Settings } from "lucide-react";
import "./Style/Navbar.css";
import { useContext } from "react";
import { AuthContext } from "../Context/AuthContextValue";
import { useNavigate, useLocation } from "react-router-dom";
import { getPageTitle } from "../config/navigation";

type NavbarProps = {
  setSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setDark: React.Dispatch<React.SetStateAction<boolean>>;
  setShowNotif: React.Dispatch<React.SetStateAction<boolean>>;
  dark: boolean;
  showNotif: boolean;
  showProfile: boolean;
  setShowProfile: React.Dispatch<React.SetStateAction<boolean>>;
};

export const Navbar = ({
  setSidebarOpen,
  dark,
  setDark,
  showNotif,
  setShowNotif,
  showProfile,
  setShowProfile,
}: NavbarProps) => {
  const auth = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();

  const pageTitle = getPageTitle(location.pathname);
  const userInit = auth?.user?.name ? auth.user.name[0].toUpperCase() : "U";

  return (
    <div className={`navbar ${dark ? "dark" : ""}`}>
      {/* LEFT */}
      <div className="flex items-center gap-3">
        <PanelLeft
          size={18}
          className="nav-sidebar-toggle cursor-pointer text-muted-foreground hover:text-foreground transition-colors"
          onClick={() => setSidebarOpen((prev) => !prev)}
        />
        <span className="nav-title">{pageTitle}</span>
      </div>

      {/* RIGHT */}
      <div className="flex items-center gap-3 extra-margin">
        <button
          onClick={() => setDark((prev) => !prev)}
          className="icon-btn"
          title={dark ? "Switch to light mode" : "Switch to dark mode"}
        >
          {dark ? <Sun size={15} /> : <Moon size={15} />}
        </button>

        <div className="relative">
          <button
            className="icon-btn-bell"
            onClick={() => setShowNotif((prev) => !prev)}
            title="Notifications"
          >
            <Bell size={16} />
          </button>

          {showNotif && (
            <div className="notif-box">
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px" }}>
                <h3 className="mono-heading-sm">Notifications</h3>
                <span className="mono-pill mono-pill-tag">0 new</span>
              </div>
              <p style={{ fontSize: "12px", color: "var(--mono-text-muted)", margin: 0 }}>
                All systems operating normally.
              </p>
            </div>
          )}
        </div>

        {/* AVATAR */}
        <div
          className="avatar cursor-pointer"
          onClick={() => setShowProfile((prev) => !prev)}
          title={auth?.user?.name || "Account"}
        >
          {userInit}
        </div>

        {/* PROFILE DROPDOWN */}
        {showProfile && (
          <div className="profile-box">
            <div style={{ padding: "8px 12px 6px 12px", borderBottom: "1px solid var(--mono-border)" }}>
              <div style={{ fontSize: "13px", fontWeight: "600", color: "var(--mono-text-primary)" }}>
                {auth?.user?.name || "User"}
              </div>
              <div style={{ fontSize: "11px", color: "var(--mono-text-muted)", marginTop: "2px" }}>
                {auth?.user?.email || auth?.user?.role}
              </div>
            </div>

            <div
              className="profile-item"
              style={{ marginTop: "4px", cursor: "pointer" }}
              onClick={() => {
                setShowProfile(false);
                navigate("/dashboard/settings");
              }}
            >
              <Settings size={15} />
              <span>Settings</span>
            </div>

            <div
              className="profile-item"
              onClick={() => {
                auth?.logout();
                navigate("/phone");
              }}
            >
              <LogOut size={15} />
              <span>Logout</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Navbar;
