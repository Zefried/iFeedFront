import React from "react";
import {
  Home,
  Settings,
  Layers,
  FolderTree,
  Bot,
} from "lucide-react";
import type { Role } from "../Context/AuthContextValue";
import { CategoriesPage } from "../Pages/Categories/CategoriesPage";
import { PlaygroundView } from "../Pages/Panels/Admin/Playground/PlaygroundView";

export interface NavigationItem {
  name: string;
  path?: string;
  icon: React.ElementType;
  element?: React.ReactNode;
  allowedRoles: Role[];
  showInSidebar?: boolean;
  children?: {
    name: string;
    path: string;
    icon: React.ElementType;
    element?: React.ReactNode;
    allowedRoles: Role[];
    showInSidebar?: boolean;
  }[];
}

/**
 * Single source of truth for:
 * 1. React Router Route configuration
 * 2. Sidebar Navigation items per role
 * 3. Page header titles in Navbar
 */
export const navigationConfig: NavigationItem[] = [
  {
    name: "Dashboard",
    icon: Home,
    path: "/dashboard",
    allowedRoles: ["admin", "sub_admin", "subadmin", "business", "user"],
    showInSidebar: true,
  },
  {
    name: "AI Playground",
    icon: Bot,
    path: "/dashboard/playground",
    element: <PlaygroundView />,
    allowedRoles: ["admin", "sub_admin", "subadmin", "business", "user"],
    showInSidebar: true,
  },
  {
    name: "Categories",
    icon: FolderTree,
    path: "/dashboard/categories",
    element: <CategoriesPage />,
    allowedRoles: ["admin", "sub_admin", "subadmin"],
    showInSidebar: true,
  },
  {
    name: "Settings",
    icon: Settings,
    path: "/dashboard/settings",
    allowedRoles: ["admin", "sub_admin", "subadmin", "business", "user"],
    showInSidebar: true,
    children: [
      {
        name: "General",
        icon: Layers,
        path: "/dashboard/settings/general",
        allowedRoles: ["admin", "sub_admin", "subadmin", "business", "user"],
        showInSidebar: true,
      },
    ],
  },
];

export interface FlattenedRoute {
  path: string;
  element: React.ReactNode;
  allowedRoles: Role[];
  name: string;
}

/**
 * Extracts all leaf routes that should be registered in React Router.
 */
export const getFlattenedRoutes = (): FlattenedRoute[] => {
  const routes: FlattenedRoute[] = [];

  for (const item of navigationConfig) {
    if (item.children) {
      for (const child of item.children) {
        if (child.path && child.element) {
          const relativePath = child.path.replace(/^\/dashboard\/?/, "");
          routes.push({
            path: relativePath,
            element: child.element,
            allowedRoles: child.allowedRoles,
            name: child.name,
          });
        }
      }
    } else if (item.path && item.element) {
      const relativePath = item.path.replace(/^\/dashboard\/?/, "");
      routes.push({
        path: relativePath,
        element: item.element,
        allowedRoles: item.allowedRoles,
        name: item.name,
      });
    }
  }

  return routes;
};

/**
 * Filters the navigation hierarchy for the sidebar according to the user's role.
 */
export const getSidebarNavigation = (role?: Role) => {
  if (!role) return [];

  return navigationConfig
    .filter((item) => item.showInSidebar !== false && item.allowedRoles.includes(role))
    .map((item) => {
      if (!item.children) {
        return {
          name: item.name,
          icon: item.icon,
          path: item.path,
        };
      }

      const visibleChildren = item.children
        .filter((child) => child.showInSidebar !== false && child.allowedRoles.includes(role))
        .map((child) => ({
          name: child.name,
          icon: child.icon,
          path: child.path,
        }));

      if (visibleChildren.length === 0 && !item.path) {
        return null;
      }

      return {
        name: item.name,
        icon: item.icon,
        path: item.path,
        children: visibleChildren.length > 0 ? visibleChildren : undefined,
      };
    })
    .filter(Boolean) as {
      name: string;
      icon: React.ElementType;
      path?: string;
      children?: { name: string; path?: string; icon?: React.ElementType }[];
    }[];
};

/**
 * Resolves the display title for any given route pathname.
 */
export const getPageTitle = (pathname: string): string => {
  if (pathname === "/dashboard" || pathname === "/dashboard/") {
    return "Dashboard";
  }

  for (const item of navigationConfig) {
    if (item.path === pathname) return item.name;
    if (item.children) {
      for (const child of item.children) {
        if (child.path === pathname) return child.name;
      }
    }
  }

  return "Dashboard";
};
