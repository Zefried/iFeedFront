import { Outlet } from "react-router-dom";
import { TopBar } from "./Components/TopBar";
import { BottomBar } from "./Components/BottomBar";
import "./PWALayout.css";

export const PWALayout = () => {
  return (
    <div className="pwa-shell">
      <TopBar />
      <main className="pwa-main">
        <Outlet />
      </main>
      <BottomBar />
    </div>
  );
};

export default PWALayout;
