import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { BookOpen, Bookmark, Home, LayoutGrid, Sprout } from "lucide-react";
import { FindmoreModal } from "./FindmoreModal";
import "./BottomBar.css";

export const BottomBar = () => {
  const [finderOpen, setFinderOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <>
      <nav className="pwa-bottombar" aria-label="Primary navigation">
        <NavLink
          to="/app/home"
          className={({ isActive }) => `pwa-nav-item ${isActive ? "is-active" : ""}`}
        >
          <Home size={20} strokeWidth={2.1} />
          <span className="pwa-nav-label">Home</span>
        </NavLink>

        <NavLink
          to="/app/goodness"
          className={({ isActive }) => `pwa-nav-item ${isActive ? "is-active" : ""}`}
        >
          <Sprout size={20} strokeWidth={2} />
          <span className="pwa-nav-label">Goodness</span>
        </NavLink>

        <button
          type="button"
          className={`pwa-nav-center ${finderOpen ? "is-active" : ""}`}
          onClick={() => setFinderOpen(true)}
        >
          <span className="pwa-nav-center-icon" aria-hidden="true">
            <BookOpen size={16} strokeWidth={2.2} />
          </span>
          <span className="pwa-nav-center-label">FindMore</span>
        </button>

        <NavLink
          to="/app/saved"
          className={({ isActive }) => `pwa-nav-item ${isActive ? "is-active" : ""}`}
        >
          <Bookmark size={20} strokeWidth={2} />
          <span className="pwa-nav-label">Saved</span>
        </NavLink>

        <NavLink
          to="/app/profile"
          className={({ isActive }) => `pwa-nav-item ${isActive ? "is-active" : ""}`}
        >
          <LayoutGrid size={20} strokeWidth={2} />
          <span className="pwa-nav-label">More</span>
        </NavLink>
      </nav>

      <FindmoreModal
        open={finderOpen}
        onClose={() => setFinderOpen(false)}
        onSelectVerse={({ chapter, surah, verse }) => {
          navigate(`/app/home?chapter=${chapter}&verse=${verse}&surah=${encodeURIComponent(surah)}`);
        }}
      />
    </>
  );
};

export default BottomBar;
