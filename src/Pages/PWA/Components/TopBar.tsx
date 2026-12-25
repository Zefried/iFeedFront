import { Link } from "react-router-dom";
import { Bell, RefreshCw, Search, User } from "lucide-react";
import "./TopBar.css";

interface TopBarProps {
  onRefresh?: () => void;
}

export const TopBar = ({ onRefresh }: TopBarProps) => {
  return (
    <header className="pwa-topbar">
      <Link to="/app/home" className="pwa-brand" aria-label="iFeed Home">
        <span className="pwa-brand-slashes" aria-hidden="true">
          <span />
          <span />
        </span>
        <span className="pwa-brand-word">iFeed</span>
      </Link>

      <div className="pwa-topbar-actions">
        <button
          type="button"
          className="pwa-tb-btn"
          aria-label="Refresh"
          onClick={() => (onRefresh ? onRefresh() : window.location.reload())}
        >
          <RefreshCw size={19} strokeWidth={1.9} />
        </button>

        <Link to="/app/explore" className="pwa-tb-btn" aria-label="Search">
          <Search size={19} strokeWidth={1.9} />
        </Link>

        <button type="button" className="pwa-tb-btn pwa-tb-bell" aria-label="Notifications">
          <Bell size={19} strokeWidth={1.9} />
          <span className="pwa-tb-dot" aria-hidden="true" />
        </button>

        <Link to="/app/profile" className="pwa-tb-avatar" aria-label="Profile">
          <User size={19} strokeWidth={1.9} />
        </Link>
      </div>
    </header>
  );
};

export default TopBar;
