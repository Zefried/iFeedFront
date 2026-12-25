import { Outlet, useLocation } from "react-router-dom";
import { TopBar } from "./Components/TopBar";
import { BottomBar } from "./Components/BottomBar";
import "./PWALayout.css";

export const PWALayout = () => {
  const { pathname } = useLocation();
  const isHome = pathname === "/home";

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
