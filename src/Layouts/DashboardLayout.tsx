import { useState, useContext, useMemo } from "react";
import { Sidebar } from "../Components/Sidebar";
import { Navbar } from "../Components/Navbar";
import { BottomNav } from "../Components/Material";
import { getSidebarNavigation } from "../config/navigation";
import { Outlet, useLocation } from "react-router-dom";
import { AuthContext } from "../Context/AuthContextValue";
import "../Components/Style/Dashboard.css";

export const DashboardLayout = () => {
  const auth = useContext(AuthContext);
  const location = useLocation();
  const isFullScreenChat = location.pathname.startsWith("/dashboard/playground");
  // Auto-close sidebar on mobile/tablet viewports (< 1024px) for clean responsive experience
  const [sidebarOpen, setSidebarOpen] = useState(() => typeof window !== "undefined" && window.innerWidth >= 1024);
  const [dark, setDark] = useState(false);
  const [showNotif, setShowNotif] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  const user = auth?.user;
  const isLoading = auth?.isLoading;
  const menu = useMemo(() => getSidebarNavigation(user?.role), [user?.role]);

  if (!auth || isLoading || !user?.role) return null;

  return (
    <div className={dark ? "dark" : ""}>
      <div className={`flex h-screen relative app ${isFullScreenChat ? "app-fullscreen-chat" : ""}`}>
        {/* Mobile Backdrop */}
        {sidebarOpen && (
          <div
            className="sidebar-backdrop"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Sidebar */}
        <Sidebar
          menu={menu}
          setSidebarOpen={setSidebarOpen}
          sidebarOpen={sidebarOpen}
        />

        {/* Right Content Viewport */}
        <div className="flex flex-col flex-1 min-w-0 max-w-full overflow-hidden">
          <Navbar
            setSidebarOpen={setSidebarOpen}
            dark={dark}
            setDark={setDark}
            showNotif={showNotif}
            setShowNotif={setShowNotif}
            showProfile={showProfile}
            setShowProfile={setShowProfile}
          />

          {/* Main scrollable container */}
          <div className="flex-1 overflow-y-auto overflow-x-hidden min-w-0 w-full main-div">
            <Outlet />
          </div>

          {/* Mobile Material Design 3 Bottom Navigation */}
          <BottomNav menu={menu} />
        </div>
      </div>
    </div>
  );
};

export default DashboardLayout;
