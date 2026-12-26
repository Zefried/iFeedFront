import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import {
  BarChart3,
  Bell,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  History,
  LogOut,
  Moon,
  RefreshCw,
  Shield,
  Sun,
  User,
  Users,
  X,
} from "lucide-react";
import api from "../../../api/axios";
import { useModalHistory } from "../hooks/useModalHistory";
import { useWeeklyScreenTimeSnapshot } from "../hooks/useWeeklyScreenTime";
import { usePwaInstall } from "../hooks/usePwaInstall";
import { loadReadHistory } from "../hooks/useReadingHistory";
import { UMMAH_DISMISS_STORAGE_KEY } from "../Templates/UmmahMessageCard";
import { FindmoreModal } from "./FindmoreModal";
import "./MoreMenuModal.css";

interface MoreMenuModalProps {
  open: boolean;
  onClose: () => void;
}

function getStoredUser(): { name?: string; phone?: string; role?: string } | null {
  try {
    const raw = localStorage.getItem("user");
    return raw ? (JSON.parse(raw) as { name?: string; phone?: string; role?: string }) : null;
  } catch {
    return null;
  }
}

export const MoreMenuModal: React.FC<MoreMenuModalProps> = ({ open, onClose }) => {
  const navigate = useNavigate();
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains("dark"));
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [analyticsOpen, setAnalyticsOpen] = useState(false);
  const [finderOpen, setFinderOpen] = useState(false);
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null);
  const [totalUsers, setTotalUsers] = useState<number | null>(null);
  const [totalPwaInstalled, setTotalPwaInstalled] = useState<number | null>(null);

  useModalHistory(open, onClose, "more-menu");
  const { days, totalMinutes } = useWeeklyScreenTimeSnapshot(open);
  const { isInstalled, isIOS, canPrompt, promptInstall } = usePwaInstall();

  const formatDuration = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    if (hrs > 0) return `${hrs}h ${remMins}m`;
    if (mins > 0) return `${mins}m`;
    if (totalSecs > 0) return `${totalSecs}s`;
    return "0m";
  };

  const todayDay = days.find((d) => d.isToday) || days[0];
  const activeDay = days.find((d) => d.key === selectedDayKey) || todayDay;
  const totalSeconds = days.reduce((sum, d) => sum + d.seconds, 0);

  const storedUser = getStoredUser();
  const isAdmin = storedUser?.role === "admin";
  const displayPhone = localStorage.getItem("pwa_user_phone") || storedUser?.phone || "";
  const historyCount = open ? loadReadHistory().length : 0;

  useEffect(() => {
    if (!open || !isAdmin) return;
    let cancelled = false;
    api
      .get<{ success: boolean; data?: { totalUsers?: number; totalPwaInstalled?: number } }>("/v1/system/admin-stats")
      .then(({ data }) => {
        if (!cancelled && data?.data) {
          if (typeof data.data.totalUsers === "number") setTotalUsers(data.data.totalUsers);
          if (typeof data.data.totalPwaInstalled === "number") setTotalPwaInstalled(data.data.totalPwaInstalled);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [open, isAdmin]);

  const finderModal = (
    <FindmoreModal
      open={finderOpen}
      onClose={() => setFinderOpen(false)}
      onSelectVerse={({ chapter, surah, verse }) => {
        navigate(`/home?chapter=${chapter}&verse=${verse}&surah=${encodeURIComponent(surah)}`);
      }}
      onSelectUmmah={() => {
        navigate("/ummah");
      }}
    />
  );

  if (!open) return finderModal;

  const maxSec = Math.max(60, ...days.map((d) => d.seconds));

  const toggleDarkMode = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("ifeed_theme", next ? "dark" : "light");
  };

  const handleInstallClick = async () => {
    if (isInstalled) return;
    if (isIOS) {
      setShowIosGuide((v) => !v);
      return;
    }
    if (canPrompt) {
      await promptInstall();
    } else {
      setShowIosGuide((v) => !v);
    }
  };

  const handleSignOut = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("pwa_user_phone");
    localStorage.removeItem("pwa_user_profile");
    localStorage.removeItem("pwa_user_location");
    onClose();
    navigate("/phone", { replace: true });
  };

  return (
    <>
      {createPortal(
        <div className="mm-backdrop" onClick={onClose}>
      <div className="mm-sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="mm-handle" aria-hidden="true" />

        <div className="mm-header">
          <div>
            <h2 className="mm-title">Menu</h2>
            {displayPhone && <span className="mm-subtitle">{displayPhone}</span>}
          </div>
          <button type="button" className="mm-close-btn" aria-label="Close menu" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="mm-scroll">
          {/* Collapsible Time Spent Analytics */}
          <button
            type="button"
            className={`mm-row mm-analytics-toggle ${analyticsOpen ? "is-open" : ""}`}
            onClick={() => setAnalyticsOpen((v) => !v)}
          >
            <span className="mm-row-icon is-purple"><BarChart3 size={17} /></span>
            <div className="mm-row-col">
              <span className="mm-row-text">Time Spent</span>
              <span className="mm-row-hint">
                {totalMinutes > 0 ? `${formatDuration(totalSeconds)} this week` : "Tap to view daily chart"}
              </span>
            </div>
            <ChevronDown
              size={17}
              className={`mm-row-arrow mm-chevron ${analyticsOpen ? "is-rotated" : ""}`}
            />
          </button>

          {analyticsOpen && (
            <section className="mm-analytics-card">
              <div className="mm-analytics-head">
                <div>
                  <span className="mm-analytics-kicker">
                    {activeDay.isToday ? "TODAY" : activeDay.label.toUpperCase()}
                  </span>
                  <div className="mm-analytics-total">{formatDuration(activeDay.seconds)}</div>
                </div>
                <span className="mm-analytics-pill">
                  Week: {formatDuration(totalSeconds)}
                </span>
              </div>

              <div className="mm-bars">
                {days.map((d) => {
                  const isSelected = d.key === activeDay.key;
                  const heightPct = d.seconds > 0 ? Math.max(14, Math.round((d.seconds / maxSec) * 100)) : 8;
                  return (
                    <button
                      key={d.key}
                      type="button"
                      className={`mm-bar-col ${isSelected ? "is-today" : ""}`}
                      onClick={() => setSelectedDayKey(d.key)}
                    >
                      <span className="mm-bar-val">
                        {isSelected ? formatDuration(d.seconds) : d.minutes > 0 ? `${d.minutes}m` : ""}
                      </span>
                      <div className="mm-bar-track">
                        <div className="mm-bar-fill" style={{ height: `${heightPct}%` }} />
                      </div>
                      <span className="mm-bar-label">{d.label}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Admin Analytics & Study Admin (only for admin role) */}
          {isAdmin && (
            <>
              <section className="mm-admin-card">
                <div className="mm-admin-left">
                  <span className="mm-admin-icon">
                    <Shield size={16} />
                  </span>
                  <div>
                    <span className="mm-admin-label">Admin Analytics</span>
                    <span className="mm-admin-sub">Users &amp; PWA installs</span>
                  </div>
                </div>
                <div className="mm-admin-stats">
                  <span className="mm-admin-count" title="Total Users">
                    <Users size={13} />
                    <span>{totalUsers !== null ? totalUsers : "—"}</span>
                  </span>
                  <span className="mm-admin-count is-pwa" title="PWA Installed">
                    <Download size={13} />
                    <span>{totalPwaInstalled !== null ? totalPwaInstalled : "—"}</span>
                  </span>
                </div>
              </section>

              <button
                type="button"
                className="mm-row"
                onClick={() => {
                  onClose();
                  navigate("/study-admin");
                }}
              >
                <span className="mm-row-icon is-purple"><Shield size={17} /></span>
                <div className="mm-row-col">
                  <span className="mm-row-text">Study Admin Panel</span>
                  <span className="mm-row-hint">Chapters, topics, skills, notes &amp; problems</span>
                </div>
                <ChevronRight size={17} className="mm-row-arrow" />
              </button>
            </>
          )}

          {/* Menu Rows */}
          <div className="mm-list">
            <button
              type="button"
              className="mm-row"
              onClick={() => {
                onClose();
                navigate("/profile");
              }}
            >
              <span className="mm-row-icon"><User size={17} /></span>
              <span className="mm-row-text">Profile</span>
              <ChevronRight size={17} className="mm-row-arrow" />
            </button>

            <button
              type="button"
              className="mm-row"
              onClick={() => {
                onClose();
                // Let MoreMenuModal's useModalHistory pop settle before opening FindmoreModal
                window.setTimeout(() => setFinderOpen(true), 80);
              }}
            >
              <span className="mm-row-icon is-purple"><BookOpen size={17} /></span>
              <div className="mm-row-col">
                <span className="mm-row-text">FindMore</span>
                <span className="mm-row-hint">Jump to any chapter or verse</span>
              </div>
              <ChevronRight size={17} className="mm-row-arrow" />
            </button>

            <button
              type="button"
              className="mm-row"
              onClick={() => {
                onClose();
                navigate("/history");
              }}
            >
              <span className="mm-row-icon"><History size={17} /></span>
              <div className="mm-row-col">
                <span className="mm-row-text">History</span>
                <span className="mm-row-hint">
                  {historyCount > 0 ? `${historyCount} card${historyCount === 1 ? "" : "s"} read` : "Read cards appear here"}
                </span>
              </div>
              <ChevronRight size={17} className="mm-row-arrow" />
            </button>

            <button
              type="button"
              className="mm-row"
              onClick={async () => {
                try {
                  localStorage.removeItem("ifeed_last_quran_pos_v1");
                  localStorage.removeItem("ifeed_read_history_v1");
                  if ("caches" in window) {
                    const keys = await caches.keys();
                    await Promise.all(keys.map((k) => caches.delete(k)));
                  }
                  if ("serviceWorker" in navigator) {
                    const regs = await navigator.serviceWorker.getRegistrations();
                    await Promise.all(regs.map((r) => r.update()));
                  }
                } catch {
                  // Ignore storage/cache errors
                }
                onClose();
                window.location.replace(`/home?v=${Date.now()}`);
              }}
            >
              <span className="mm-row-icon"><RefreshCw size={17} /></span>
              <span className="mm-row-text">Refresh Feed</span>
              <ChevronRight size={17} className="mm-row-arrow" />
            </button>

            <button
              type="button"
              className="mm-row"
              onClick={() => {
                try {
                  localStorage.removeItem(UMMAH_DISMISS_STORAGE_KEY);
                } catch {
                  // Ignore storage errors
                }
                onClose();
                navigate("/ummah", { state: { showUmmahMessage: Date.now() } });
              }}
            >
              <span className="mm-row-icon"><Bell size={17} /></span>
              <div className="mm-row-col">
                <span className="mm-row-text">Notifications</span>
                <span className="mm-row-hint">Daily reminders coming soon</span>
              </div>
              <ChevronRight size={17} className="mm-row-arrow" />
            </button>

            <button type="button" className="mm-row" onClick={toggleDarkMode}>
              <span className="mm-row-icon">
                {isDark ? <Sun size={17} /> : <Moon size={17} />}
              </span>
              <span className="mm-row-text">Dark Mode</span>
              <span className={`mm-toggle ${isDark ? "is-on" : ""}`} aria-hidden="true">
                <span className="mm-toggle-knob" />
              </span>
            </button>

            <button
              type="button"
              className="mm-row"
              onClick={() => void handleInstallClick()}
            >
              <span className={`mm-row-icon ${isInstalled ? "is-installed" : ""}`}>
                {isInstalled ? <CheckCircle2 size={17} /> : <Download size={17} />}
              </span>
              <div className="mm-row-col">
                <span className="mm-row-text">
                  {isInstalled ? "App Installed" : "Install as App"}
                </span>
                {!isInstalled && (
                  <span className="mm-row-hint">Less than 1 MB · fast &amp; lightweight</span>
                )}
              </div>
              {isInstalled ? (
                <span className="mm-installed-pill">Installed</span>
              ) : (
                <ChevronRight size={17} className="mm-row-arrow" />
              )}
            </button>

            {showIosGuide && !isInstalled && (
              <div className="mm-ios-guide">
                {isIOS ? (
                  <>
                    <strong>Install on iPhone / iPad:</strong> Tap the <b>Share</b> button in
                    Safari, then select <b>Add to Home Screen</b>.
                  </>
                ) : (
                  <>
                    <strong>Install on Android / Desktop:</strong> Open browser menu (<b>⋮</b>) and
                    tap <b>Install app</b> or <b>Add to Home Screen</b>.
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        <button type="button" className="mm-signout-btn" onClick={handleSignOut}>
          <LogOut size={16} />
          <span>Sign out</span>
        </button>
      </div>
    </div>,
    document.body
      )}
      {finderModal}
    </>
  );
};

export default MoreMenuModal;
