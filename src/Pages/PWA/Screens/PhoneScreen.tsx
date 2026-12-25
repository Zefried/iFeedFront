import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Lock, MapPin } from "lucide-react";
import { PhoneInput } from "../Components/PhoneInput";
import { useUserLocation } from "../hooks/useUserLocation";
import "./PhoneScreen.css";
import "./PhoneScreen.response.css";

const PHONE_KEY = "pwa_user_phone";

export const PhoneScreen = () => {
  const navigate = useNavigate();
  const { location, loading: locLoading, error: locError, requestLocation } = useUserLocation();
  const [dialCode, setDialCode] = useState(location?.dialCode || "");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (location?.dialCode && !dialCode) {
      setDialCode(location.dialCode);
    }
  }, [location?.dialCode, dialCode]);

  const handleDetectLocation = async () => {
    const resolved = await requestLocation();
    if (resolved?.dialCode) setDialCode(resolved.dialCode);
  };

  const handleContinue = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 7 || digits.length > 15) {
      setError("Enter a valid phone number (7–15 digits).");
      return;
    }
    setError("");
    const fullNumber = dialCode ? `${dialCode}${digits}` : digits;
    localStorage.setItem(PHONE_KEY, fullNumber);
    navigate("/app/home", { replace: true });
  };

  const locationLabel = location
    ? [location.city, location.country].filter(Boolean).join(", ")
    : "";

  return (
    <div className="phone-screen">
      <div className="phone-card">
        <div className="phone-brand-mark" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>

        <h1 className="phone-title">Welcome</h1>
        <p className="phone-subtitle">Enter your phone number to continue.</p>

        <form className="phone-form" onSubmit={handleContinue}>
          <PhoneInput
            dialCode={dialCode}
            onDialCodeChange={setDialCode}
            phone={phone}
            onPhoneChange={setPhone}
            autoFocus
          />

          <button
            type="button"
            className="phone-loc-btn"
            onClick={() => void handleDetectLocation()}
            disabled={locLoading}
          >
            <MapPin size={14} />
            <span>
              {locLoading
                ? "Detecting location..."
                : locationLabel
                  ? locationLabel
                  : "Auto-detect country & city"}
            </span>
          </button>

          {(error || locError) && (
            <p className="phone-error">{error || locError}</p>
          )}

          <button type="submit" className="phone-submit-btn">
            <span>Continue</span>
            <ArrowRight size={17} />
          </button>
        </form>

        <p className="phone-secure">
          <Lock size={13} />
          <span>Secure &amp; private login</span>
        </p>
      </div>
    </div>
  );
};

export default PhoneScreen;
