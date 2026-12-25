import { Navigate } from "react-router-dom";
import { useContext } from "react";
import { AuthContext } from "../Context/AuthContextValue";
import type { ReactNode } from "react";

export const ProtectedRoute = ({
  children,
  allowedRoles,
}: {
  children: ReactNode; // since we're wrapping other components
  allowedRoles?: string[];
}) => {
  const authContext = useContext(AuthContext);
  const role = authContext?.user?.role;

  // prevent flicker
  if (!authContext || authContext.isLoading) return null;

  // not logged in — send straight to consumer phone sign-in (never legacy /login)
  if (!authContext.isAuthenticated) {
    return <Navigate to="/phone" replace />;
  }

  // role check — never render admin routes for regular users
  if (allowedRoles && (!role || !allowedRoles.includes(role))) {
    return <Navigate to="/home" replace />;
  }

  return <>{children}</>; // safe render
};