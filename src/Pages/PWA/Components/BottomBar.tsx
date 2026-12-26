import { useState } from "react";
import { NavLink } from "react-router-dom";
import { Bookmark, GraduationCap, Home, LayoutGrid } from "lucide-react";
import { MoreMenuModal } from "./MoreMenuModal";
import "./BottomBar.css";

export const BottomBar = () => {
  const [moreOpen, setMoreOpen] = useState(false);

  return (
    <>
      <nav className="pwa-bottombar is-admin-bar" aria-label="Primary navigation">
        <NavLink
          to="/home"
          className={({ isActive }) => `pwa-nav-item ${isActive ? "is-active" : ""}`}
        >
          <Home size={20} strokeWidth={2.1} />
          <span className="pwa-nav-label">Home</span>
        </NavLink>

        <NavLink
          to="/study-admin"
          className={({ isActive }) => `pwa-nav-item ${isActive ? "is-active" : ""}`}
        >
          <GraduationCap size={20} strokeWidth={2} />
          <span className="pwa-nav-label">Study Hub</span>
        </NavLink>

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
