import { createBrowserRouter, Navigate, useRouteError, Outlet } from "react-router-dom";
import { Suspense } from "react";
import { AlertCircle, RefreshCw, ArrowLeft } from "lucide-react";
import { DashboardLayout } from "../Layouts/DashboardLayout";
import { Login } from "../Pages/Auth/Login";
import { ProtectedRoute } from "./ProtectedRoutes";
import { Unauthorized } from "../Pages/Auth/Unauthorized";
import { DashboardHome } from "../Pages/Dashboard/DashboardHome";
import { getFlattenedRoutes } from "../config/navigation";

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
          {error?.message || error?.statusText || "An unexpected error occurred while rendering this dashboard view."}
        </p>

        <div style={{ display: "flex", gap: "10px", justifyContent: "center" }}>
          <button
            className="mono-btn mono-btn-secondary"
            onClick={() => window.location.reload()}
          >
            <RefreshCw size={14} />
            <span>Reload View</span>
          </button>
          <a
            href="/dashboard"
            className="mono-btn mono-btn-primary"
            style={{ textDecoration: "none" }}
          >
            <ArrowLeft size={14} />
            <span>Dashboard</span>
          </a>
        </div>
      </div>
    </div>
  );
};

const RootLayout = () => <Outlet />;

const dynamicRoutes = getFlattenedRoutes();

const router = createBrowserRouter([
  {
    element: <RootLayout />,
    errorElement: <RouteErrorBoundary />,
    children: [
      // Root redirect
      {
        path: "/",
        element: <Navigate to="/dashboard" replace />,
      },

      // Auth Routes
      {
        path: "/login",
        element: <Login />,
      },
      {
        path: "/unauthorized",
        element: <Unauthorized />,
      },

      // Protected Dashboard
      {
        path: "/dashboard",
        element: (
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        ),
        errorElement: <RouteErrorBoundary />,
        children: [
          {
            index: true,
            element: <DashboardHome />,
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

      // Wildcard fallback
      {
        path: "*",
        element: <Navigate to="/dashboard" replace />,
      },
    ],
  },
]);

export default router;
