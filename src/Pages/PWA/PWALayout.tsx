import { Outlet, useLocation } from "react-router-dom";
import { TopBar } from "./Components/TopBar";
import { BottomBar } from "./Components/BottomBar";
import { useTrackScreenTime } from "./hooks/useWeeklyScreenTime";
import "./PWALayout.css";

export const PWALayout = () => {
  const { pathname } = useLocation();
  const isHome = pathname === "/home" || pathname === "/ummah";
  useTrackScreenTime();

  return (
    <div className={`pwa-shell ${isHome ? "is-home" : ""}`}>
      <TopBar />
      <main className="pwa-main">
        <Outlet />
      </main>
      <BottomBar />
    </div>
  );
};

export default PWALayout;
