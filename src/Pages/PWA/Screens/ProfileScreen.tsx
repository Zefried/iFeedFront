import React, { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Camera,
  Check,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Phone,
  Send,
  User,
} from "lucide-react";
import { useUserLocation } from "../hooks/useUserLocation";
import "./ProfileScreen.css";
import "./ProfileScreen.response.css";

const PHONE_KEY = "pwa_user_phone";
const PROFILE_KEY = "pwa_user_profile";

interface StoredProfile {
  name: string;
  email: string;
  locationText: string;
  avatarUrl: string;
}

function readProfile(fallbackLocation: string): StoredProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<StoredProfile>;
      return {
        name: p.name || "",
        email: p.email || "",
        locationText: p.locationText || fallbackLocation,
        avatarUrl: p.avatarUrl || "",
      };
    }
  } catch {
    // ignore invalid cache
  }
  return { name: "", email: "", locationText: fallbackLocation, avatarUrl: "" };
}

export const ProfileScreen = () => {
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const { location, loading: locLoading, requestLocation, clearLocation } = useUserLocation();

  const initialLoc = location
    ? [location.city, location.state, location.country].filter(Boolean).join(", ")
    : "";

  const savedPhone = (() => {
    const direct = localStorage.getItem(PHONE_KEY);
    if (direct) return direct;
    try {
      const u = JSON.parse(localStorage.getItem("user") || "{}") as { phone?: string };
      return u.phone || "";
    } catch {
      return "";
    }
  })();

  const [profile, setProfile] = useState<StoredProfile>(() => readProfile(initialLoc));
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setProfile((prev) => ({ ...prev, avatarUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFetchLocation = async () => {
    const resolved = await requestLocation();
    if (!resolved) return;
    const label = [resolved.city, resolved.state, resolved.country].filter(Boolean).join(", ");
    if (label) {
      setProfile((prev) => ({ ...prev, locationText: label }));
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    setNewPassword("");
    setSavedMsg("Profile saved.");
    window.setTimeout(() => setSavedMsg(""), 2200);
  };

  const handleLogout = () => {
    localStorage.removeItem(PHONE_KEY);
    localStorage.removeItem(PROFILE_KEY);
    clearLocation();
    navigate("/phone", { replace: true });
  };

  return (
    <section className="pf-screen">
      <div className="pf-header">
        <button
          type="button"
          className="pf-back-btn"
          aria-label="Back"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft size={20} />
        </button>
        <h1 className="pf-heading">Profile</h1>
      </div>

      <form className="pf-form" onSubmit={handleSave}>
        <div className="pf-card pf-photo-card">
          <button
            type="button"
            className="pf-avatar-btn"
            onClick={() => fileRef.current?.click()}
            aria-label="Upload profile photo"
          >
            {profile.avatarUrl ? (
              <img src={profile.avatarUrl} alt="Profile" className="pf-avatar-img" />
            ) : (
              <User size={38} className="pf-avatar-fallback" />
            )}
            <span className="pf-camera-badge" aria-hidden="true">
              <Camera size={14} />
            </span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="pf-file-input"
            onChange={handlePhotoChange}
          />
          <span className="pf-photo-hint">Tap photo to upload</span>
        </div>

        <div className="pf-card pf-fields-card">
          <div className="pf-field">
            <label className="pf-label" htmlFor="pf-name">
              <User size={14} />
              <span>Name</span>
            </label>
            <input
              id="pf-name"
              type="text"
              className="pf-input"
              placeholder="Your name"
              value={profile.name}
              onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
            />
          </div>

          <div className="pf-field">
            <label className="pf-label" htmlFor="pf-phone">
              <Phone size={14} />
              <span>Phone</span>
            </label>
            <input
              id="pf-phone"
              type="text"
              className="pf-input pf-input-readonly"
              value={savedPhone || "Not linked"}
              readOnly
            />
          </div>

          <div className="pf-field">
            <label className="pf-label" htmlFor="pf-email">
              <Mail size={14} />
              <span>Email</span>
            </label>
            <input
              id="pf-email"
              type="email"
              className="pf-input"
              placeholder="you@example.com"
              value={profile.email}
              onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))}
            />
          </div>

          <div className="pf-field">
            <label className="pf-label" htmlFor="pf-password">
              <Lock size={14} />
              <span>New Password (optional)</span>
            </label>
            <div className="pf-password-wrap">
              <input
                id="pf-password"
                type={showPassword ? "text" : "password"}
                className="pf-input pf-password-input"
                placeholder="Leave blank to keep current"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
              <button
                type="button"
                className="pf-eye-btn"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((v) => !v)}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div className="pf-field">
            <label className="pf-label" htmlFor="pf-location">
              <MapPin size={14} />
              <span>Location</span>
            </label>
            <div className="pf-location-row">
              <input
                id="pf-location"
                type="text"
                className="pf-input"
                placeholder="City, State, Country"
                value={profile.locationText}
                onChange={(e) => setProfile((p) => ({ ...p, locationText: e.target.value }))}
              />
              <button
                type="button"
                className="pf-fetch-btn"
                onClick={() => void handleFetchLocation()}
                disabled={locLoading}
              >
                <Send size={13} />
                <span>{locLoading ? "..." : "Fetch"}</span>
              </button>
            </div>
          </div>
        </div>

        {savedMsg && <p className="pf-saved-msg">{savedMsg}</p>}

        <button type="submit" className="pf-save-btn">
          <Check size={17} />
          <span>Save Profile</span>
        </button>
      </form>

      <p className="pf-legal">
        By continuing, you agree to our{" "}
        <a href="#terms" className="pf-legal-link">Terms</a> &amp;{" "}
        <a href="#privacy" className="pf-legal-link">Privacy Policy</a>.
      </p>

      <button type="button" className="pf-logout-btn" onClick={handleLogout}>
        <LogOut size={14} />
        <span>Sign out</span>
      </button>
    </section>
  );
};

export default ProfileScreen;
