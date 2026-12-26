import { useState } from "react";
import { NavLink } from "react-router-dom";
import {
  Activity,
  Bookmark,
  GraduationCap,
  HeartHandshake,
  Home,
  LayoutGrid,
} from "lucide-react";
import { MoreMenuModal } from "./MoreMenuModal";
import "./BottomBar.css";

function isAdminUser(): boolean {
  try {
    const raw = localStorage.getItem("user");
    const user = raw ? (JSON.parse(raw) as { role?: string }) : null;
    return user?.role === "admin";
  } catch {
    return false;
  }
}

export const BottomBar = () => {
  const [moreOpen, setMoreOpen] = useState(false);
  const isAdmin = isAdminUser();

  return (
    <>
      <nav
        className={`pwa-bottombar ${isAdmin ? "is-admin-bar" : ""}`}
        aria-label="Primary navigation"
      >
        <NavLink
          to="/home"
          className={({ isActive }) => `pwa-nav-item ${isActive ? "is-active" : ""}`}
        >
          <Home size={20} strokeWidth={2.1} />
          <span className="pwa-nav-label">Home</span>
        </NavLink>

        {isAdmin ? (
          <NavLink
            to="/study-admin"
            className={({ isActive }) => `pwa-nav-item ${isActive ? "is-active" : ""}`}
          >
            <GraduationCap size={20} strokeWidth={2} />
            <span className="pwa-nav-label">Study Hub</span>
          </NavLink>
        ) : (
          <>
            <NavLink
              to="/ummah"
              className={({ isActive }) => `pwa-nav-item ${isActive ? "is-active" : ""}`}
            >
              <HeartHandshake size={20} strokeWidth={2} />
              <span className="pwa-nav-label">Community</span>
            </NavLink>

            <NavLink
              to="/pulse"
              className={({ isActive }) => `pwa-nav-item ${isActive ? "is-active" : ""}`}
            >
              <Activity size={20} strokeWidth={2} />
              <span className="pwa-nav-label">Pulse</span>
            </NavLink>
          </>
        )}

        <NavLink
          to="/saved"
          className={({ isActive }) => `pwa-nav-item ${isActive ? "is-active" : ""}`}
        >
          <Bookmark size={20} strokeWidth={2} />
          <span className="pwa-nav-label">Saved</span>
        </NavLink>

        <button
          type="button"
          className={`pwa-nav-item ${moreOpen ? "is-active" : ""}`}
          onClick={() => setMoreOpen(true)}
        >
          <LayoutGrid size={20} strokeWidth={2} />
          <span className="pwa-nav-label">More</span>
        </button>
      </nav>

      <MoreMenuModal open={moreOpen} onClose={() => setMoreOpen(false)} />
    </>
  );
};

export default BottomBar;
