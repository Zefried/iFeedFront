import { useState, useEffect } from "react";
import { ChevronDown } from "lucide-react";
import "./Style/Sidebar.css";
import { useNavigate, useLocation } from "react-router-dom";

type MenuItem = {
  name: string;
  icon: React.ElementType;
  path?: string;
  children?: {
    name: string;
    path?: string;
    icon?: React.ElementType;
  }[];
};

type SidebarProps = {
  menu: MenuItem[];
  sidebarOpen: boolean;
  setSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>;
};

export const Sidebar = ({
  menu,
  sidebarOpen,
  setSidebarOpen,
}: SidebarProps) => {
  const navigate = useNavigate();
  const location = useLocation();

  const isMobile = window.innerWidth < 768;

  // Track expanded state for each dropdown category independently
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    const activeParent = menu.find((item) =>
      item.children?.some((sub) => location.pathname === sub.path)
    );
    if (activeParent) {
      initial[activeParent.name] = true;
    }
    return initial;
  });

  // Automatically expand parent group when navigating to a new route
  useEffect(() => {
    const activeParent = menu.find((item) =>
      item.children?.some((sub) => location.pathname === sub.path)
    );
    if (activeParent) {
      setExpandedGroups((prev) => {
        if (prev[activeParent.name]) return prev;
        return { ...prev, [activeParent.name]: true };
      });
    }
  }, [location.pathname, menu]);

  const toggleGroup = (groupName: string) => {
    if (!sidebarOpen) {
      setSidebarOpen(true);
      setExpandedGroups((prev) => ({ ...prev, [groupName]: true }));
      return;
    }
    setExpandedGroups((prev) => ({
      ...prev,
      [groupName]: !prev[groupName],
    }));
  };

  return (
    <div className={`sidebar ${sidebarOpen ? "open" : "closed"}`}>
      {/* Brand */}
      <div className="sidebar-brand">
        <div className="brand-logo overflow-hidden p-0.5">
          <img src="/app-icon.png" alt="Console" className="w-full h-full object-cover rounded-[8px]" />
        </div>

        {sidebarOpen && (
          <span className="brand-name">Console</span>
        )}
      </div>

      {/* Navigation */}
      <nav className="nav">
        {menu.map((item) => {
          const Icon = item.icon;
          const isOpen = Boolean(expandedGroups[item.name]);

          const isDirectActive = item.path && location.pathname === item.path;
          const isChildActive = Boolean(
            item.children?.some((sub) => location.pathname === sub.path)
          );

          return (
            <div key={item.name} className="menu-group">
              {/* Menu Item */}
              <div
                onClick={() => {
                  if (item.children) {
                    toggleGroup(item.name);
                  } else if (item.path) {
                    navigate(item.path);
                    if (isMobile) setSidebarOpen(false);
                  }
                }}
                className={`menu-item ${
                  isDirectActive || (isChildActive && !isOpen) ? "active" : ""
                }`}
              >
                <div className="menu-left">
                  <Icon className="icon" size={18} />
                  {sidebarOpen && <span>{item.name}</span>}
                </div>

                {item.children && sidebarOpen && (
                  <ChevronDown
                    className={`dropdown-icon ${isOpen ? "rotate" : ""}`}
                    size={16}
                  />
                )}
              </div>

              {/* Submenu */}
              {item.children && isOpen && sidebarOpen && (
                <div className="submenu">
                  {item.children.map((sub) => {
                    const isSubActive = location.pathname === sub.path;
                    const SubIcon = sub.icon;

                    return (
                      <div
                        key={sub.name}
                        onClick={() => {
                          if (sub.path) {
                            navigate(sub.path);
                            if (isMobile) setSidebarOpen(false);
                          }
                        }}
                        className={`submenu-item ${isSubActive ? "active" : ""}`}
                      >
                        {SubIcon && <SubIcon className="sub-icon" size={14} />}
                        <span>{sub.name}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>
    </div>
  );
};

export default Sidebar;
