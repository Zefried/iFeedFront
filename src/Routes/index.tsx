import { createBrowserRouter, Navigate, useRouteError, Outlet } from "react-router-dom";
import { lazy, Suspense } from "react";
import { AlertCircle, RefreshCw, ArrowLeft } from "lucide-react";
import { ProtectedRoute } from "./ProtectedRoutes";
import { PWALayout } from "../Pages/PWA/PWALayout";
import { PhoneScreen } from "../Pages/PWA/Screens/PhoneScreen";
import { HomeScreen } from "../Pages/PWA/Screens/HomeScreen";
import { getFlattenedRoutes } from "../config/navigation";

const DashboardLayout = lazy(() =>
  import("../Layouts/DashboardLayout").then((m) => ({ default: m.DashboardLayout }))
);
const DashboardHome = lazy(() =>
  import("../Pages/Dashboard/DashboardHome").then((m) => ({ default: m.DashboardHome }))
);
const ExploreScreen = lazy(() =>
  import("../Pages/PWA/Screens/ExploreScreen").then((m) => ({ default: m.ExploreScreen }))
);
const SavedScreen = lazy(() =>
  import("../Pages/PWA/Screens/SavedScreen").then((m) => ({ default: m.SavedScreen }))
);
const HistoryScreen = lazy(() =>
  import("../Pages/PWA/Screens/HistoryScreen").then((m) => ({ default: m.HistoryScreen }))
);
const ProfileScreen = lazy(() =>
  import("../Pages/PWA/Screens/ProfileScreen").then((m) => ({ default: m.ProfileScreen }))
);
const StudyAdminScreen = lazy(() =>
  import("../Pages/PWA/Screens/StudyAdminScreen").then((m) => ({ default: m.StudyAdminScreen }))
);

const LazyFallback = () => (
  <div style={{ padding: "36px 20px", textAlign: "center", fontSize: "13px", color: "#64748b" }}>
    Loading...
  </div>
);

export const RouteErrorBoundary = () => {
  const error: any = useRouteError();
  console.error("Route error boundary caught:", error);

  return (
    <div
      style={{
        minHeight: "80vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
        background: "var(--mono-canvas)",
      }}
    >
      <div
        className="mono-card"
        style={{
          maxWidth: "480px",
          width: "100%",
          textAlign: "center",
          padding: "36px 28px",
          boxShadow: "var(--mono-shadow-md)",
        }}
      >
        <div
          style={{
            width: "48px",
            height: "48px",
            borderRadius: "50%",
            background: "rgba(239, 68, 68, 0.1)",
            color: "#ef4444",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 16px",
          }}
        >
          <AlertCircle size={24} />
        </div>
        <h2 style={{ fontSize: "18px", fontWeight: 600, color: "var(--mono-text-primary)", marginBottom: "8px" }}>
          Unexpected View Error
        </h2>
        <p style={{ fontSize: "13px", color: "var(--mono-text-muted)", marginBottom: "20px", lineHeight: 1.5 }}>
          {error?.message || error?.statusText || "Something went wrong while loading this screen."}
        </p>

        <div style={{ display: "flex", gap: "10px", justifyContent: "center" }}>
          <button
            className="mono-btn mono-btn-secondary"
            onClick={() => window.location.reload()}
          >
            <RefreshCw size={14} />
            <span>Reload</span>
          </button>
          <a
            href="/home"
            className="mono-btn mono-btn-primary"
            style={{ textDecoration: "none" }}
          >
            <ArrowLeft size={14} />
            <span>Home</span>
          </a>
        </div>
      </div>
    </div>
  );
};

const RootLayout = () => <Outlet />;

const ConsumerRootRedirect = () => {
  const hasPhone = Boolean(localStorage.getItem("pwa_user_phone"));
  return <Navigate to={hasPhone ? "/home" : "/phone"} replace />;
};

const dynamicRoutes = getFlattenedRoutes();

const router = createBrowserRouter([
  {
    element: <RootLayout />,
    errorElement: <RouteErrorBoundary />,
    children: [
      // Root opens iFeed consumer PWA (never admin /login)
      {
        path: "/",
        element: <ConsumerRootRedirect />,
      },

      // Consumer iFeed PWA Routes (clean root paths)
      {
        path: "/phone",
        element: <PhoneScreen />,
      },
      {
        element: <PWALayout />,
        errorElement: <RouteErrorBoundary />,
        children: [
          {
            path: "/home",
            element: <HomeScreen category="Quran" />,
          },
          {
            path: "/ummah",
            element: <HomeScreen category="Community" />,
          },
          {
            path: "/pulse",
            element: <HomeScreen excludeCategories={["Quran", "Community"]} />,
          },
          {
            path: "/goodness",
            element: <Navigate to="/ummah" replace />,
          },
          {
            path: "/explore",
            element: (
              <Suspense fallback={<LazyFallback />}>
                <ExploreScreen />
              </Suspense>
            ),
          },
          {
            path: "/saved",
            element: (
              <Suspense fallback={<LazyFallback />}>
                <SavedScreen />
              </Suspense>
            ),
          },
          {
            path: "/history",
            element: (
              <Suspense fallback={<LazyFallback />}>
                <HistoryScreen />
              </Suspense>
            ),
          },
          {
            path: "/profile",
            element: (
              <Suspense fallback={<LazyFallback />}>
                <ProfileScreen />
              </Suspense>
            ),
          },
          {
            path: "/study-admin",
            element: (
              <ProtectedRoute allowedRoles={["admin"]}>
                <Suspense fallback={<LazyFallback />}>
                  <StudyAdminScreen />
                </Suspense>
              </ProtectedRoute>
            ),
          },
        ],
      },

      // Legacy /app/* redirect -> clean root URLs
      {
        path: "/app/*",
        element: <Navigate to="/home" replace />,
      },

      // Redirect legacy /login and /unauthorized to consumer flow
      {
        path: "/login",
        element: <Navigate to="/phone" replace />,
      },
      {
        path: "/unauthorized",
        element: <Navigate to="/home" replace />,
      },

      // Protected Admin Dashboard (strictly role === "admin" only; users redirect to /home)
      {
        path: "/dashboard",
        element: (
          <ProtectedRoute allowedRoles={["admin"]}>
            <Suspense fallback={<LazyFallback />}>
              <DashboardLayout />
            </Suspense>
          </ProtectedRoute>
        ),
        errorElement: <RouteErrorBoundary />,
        children: [
          {
            index: true,
            element: (
              <Suspense fallback={<LazyFallback />}>
                <DashboardHome />
              </Suspense>
            ),
          },
          ...dynamicRoutes.map((route) => ({
            path: route.path,
            element: (
              <ProtectedRoute allowedRoles={route.allowedRoles}>
                <Suspense
                  fallback={
                    <div style={{ padding: "40px", textAlign: "center", color: "var(--mono-text-muted)" }}>
                      Loading {route.name}...
                    </div>
                  }
                >
                  {route.element}
                </Suspense>
              </ProtectedRoute>
            ),
          })),
          {
            path: "*",
            element: <Navigate to="/dashboard" replace />,
          },
        ],
      },

      // Wildcard fallback -> iFeed root (never admin dashboard)
      {
        path: "*",
        element: <Navigate to="/" replace />,
      },
    ],
  },
]);

export default router;
