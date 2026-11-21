import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../../api/axios";
import {
  ShieldAlert,
  Activity,
  FolderTree,
  Database,
  ArrowRight,
  RefreshCw,
  CheckCircle,
  Server,
  Bot,
} from "lucide-react";
import { PlaygroundView } from "./Playground/PlaygroundView";
import "./Styles/AdminPanel.css";

interface HealthData {
  status: string;
  uptime: number;
  database: string;
  dbLatencyMs: number;
  service: string;
}

export const AdminPanel: React.FC = () => {
  const [activeTab, setActiveTab] = useState<"diagnostics" | "playground">("playground");
  const [health, setHealth] = useState<HealthData | null>(null);
  const [categoriesCount, setCategoriesCount] = useState<number>(0);
  const [subCount, setSubCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);

  const fetchMetrics = async () => {
    try {
      setLoading(true);
      const [healthRes, catRes] = await Promise.all([
        api.get<{ success: boolean; data: HealthData }>("/v1/system/health"),
        api.get<{ success: boolean; data: any[] }>("/v1/categories"),
      ]);

      if (healthRes.data?.data) {
        setHealth(healthRes.data.data);
      }
      if (catRes.data?.data) {
        setCategoriesCount(catRes.data.data.length);
        const subs = catRes.data.data.reduce(
          (acc: number, cat: any) => acc + (cat.subCategories?.length || 0),
          0
        );
        setSubCount(subs);
      }
    } catch (err) {
      console.error("Failed to load admin panel metrics:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, []);

  return (
    <div className="adm-container">
      {/* Hero Welcome */}
      <div className="adm-hero">
        <div className="adm-hero-content">
          <div className="adm-hero-icon">
            <ShieldAlert size={22} />
          </div>
          <div>
            <h1 className="adm-hero-title">Admin Management Panel</h1>
            <p className="adm-hero-desc">
              Real-time system health, editorial hierarchy, and operational diagnostics.
            </p>
          </div>
        </div>

        <div className="adm-hero-actions">
          <button onClick={fetchMetrics} disabled={loading} className="adm-btn-refresh">
            <RefreshCw size={13} className={loading ? "spin" : ""} />
            <span>Refresh Metrics</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="adm-nav-tabs">
        <button
          onClick={() => setActiveTab("playground")}
          className={`adm-tab-btn ${activeTab === "playground" ? "active" : ""}`}
        >
          <Bot size={15} />
          <span>AI & Voice Playground</span>
        </button>
        <button
          onClick={() => setActiveTab("diagnostics")}
          className={`adm-tab-btn ${activeTab === "diagnostics" ? "active" : ""}`}
        >
          <Activity size={15} />
          <span>System Diagnostics</span>
        </button>
      </div>

      {activeTab === "playground" ? (
        <PlaygroundView />
      ) : (
        <>
          {/* Metrics Grid */}
          <div className="adm-grid">
        {/* System Status */}
        <div className="adm-stat-card">
          <div className="adm-stat-top">
            <span className="adm-stat-label">System Health</span>
            <div className="adm-stat-icon-wrap" style={{ background: "rgba(16, 185, 129, 0.1)", color: "#10b981" }}>
              <Activity size={16} />
            </div>
          </div>
          <p className="adm-stat-value">{health?.status === "ok" ? "Operational" : "Degraded"}</p>
          <div className="adm-stat-meta">
            <CheckCircle size={14} style={{ color: "#10b981" }} />
            <span>Service: {health?.service || "pov-backend"}</span>
          </div>
        </div>

        {/* Database Latency */}
        <div className="adm-stat-card">
          <div className="adm-stat-top">
            <span className="adm-stat-label">Supabase DB</span>
            <div className="adm-stat-icon-wrap" style={{ background: "rgba(59, 130, 246, 0.1)", color: "#3b82f6" }}>
              <Database size={16} />
            </div>
          </div>
          <p className="adm-stat-value">
            {health?.dbLatencyMs !== undefined ? `${health.dbLatencyMs} ms` : "Connected"}
          </p>
          <div className="adm-stat-meta">
            <span>Pooler: PostgreSQL (port 6543)</span>
          </div>
        </div>

        {/* Categories Count */}
        <div className="adm-stat-card">
          <div className="adm-stat-top">
            <span className="adm-stat-label">Editorial Categories</span>
            <div className="adm-stat-icon-wrap" style={{ background: "rgba(147, 51, 234, 0.1)", color: "#9333ea" }}>
              <FolderTree size={16} />
            </div>
          </div>
          <p className="adm-stat-value">{categoriesCount}</p>
          <div className="adm-stat-meta">
            <span>{subCount} Primary Subcategories</span>
          </div>
        </div>

        {/* Server Uptime */}
        <div className="adm-stat-card">
          <div className="adm-stat-top">
            <span className="adm-stat-label">Process Uptime</span>
            <div className="adm-stat-icon-wrap" style={{ background: "rgba(245, 158, 11, 0.1)", color: "#f59e0b" }}>
              <Server size={16} />
            </div>
          </div>
          <p className="adm-stat-value">
            {health?.uptime ? `${Math.floor(health.uptime / 60)} mins` : "Active"}
          </p>
          <div className="adm-stat-meta">
            <span>Continuous background heartbeat</span>
          </div>
        </div>
      </div>

      {/* Quick Navigation Cards */}
      <div className="adm-section-card">
        <div className="adm-section-header">
          <h2 className="adm-section-title">Direct Administrative Actions</h2>
        </div>

        <div className="adm-links-row">
          <Link to="/dashboard/playground" className="adm-quick-link">
            <span>Launch AI & Voice Playground</span>
            <ArrowRight size={14} />
          </Link>

          <Link to="/dashboard/categories" className="adm-quick-link">
            <span>Manage Editorial Categories</span>
            <ArrowRight size={14} />
          </Link>

          <Link to="/dashboard/settings" className="adm-quick-link">
            <span>System Settings & Keys</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
      </>
      )}
    </div>
  );
};
