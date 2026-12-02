import React from "react";
import { NavLink } from "react-router-dom";

interface BottomNavItem {
  name: string;
  path?: string;
  icon: React.ElementType;
  showInSidebar?: boolean;
  children?: {
    name: string;
    path?: string;
    icon?: React.ElementType;
  }[];
}

interface BottomNavProps {
  menu: BottomNavItem[];
}

/**
 * Material Design 3 Mobile Bottom Navigation Bar.
 * Renders automatically on < 768px viewports using role-filtered navigation items.
 */
export const BottomNav: React.FC<BottomNavProps> = ({ menu }) => {
  const items = menu
    .filter((item) => item.showInSidebar !== false && item.path)
    .slice(0, 5); // MD3 spec: max 5 destinations in bottom bar

  if (items.length === 0) return null;

  return (
    <nav className="md-bottom-nav" aria-label="Mobile Navigation">
      {items.map((item) => {
        const Icon = item.icon;
        const targetPath = item.children?.[0]?.path || item.path || "/dashboard";

        return (
          <NavLink
            key={item.name}
            to={targetPath}
            end={targetPath === "/dashboard"}
            className={({ isActive }) =>
              `md-bottom-nav-item ${isActive ? "active" : ""}`
            }
          >
            <span className="md-bottom-nav-pill">
              <Icon size={20} />
            </span>
            <span>{item.name}</span>
          </NavLink>
        );
      })}
    </nav>
  );
};
