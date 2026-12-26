import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Lock } from "lucide-react";
import api from "../../../api/axios";
import { PhoneInput } from "../Components/PhoneInput";
import "./PhoneScreen.css";
import "./PhoneScreen.response.css";

const PHONE_KEY = "pwa_user_phone";

function isFakePhoneDigits(digits: string): boolean {
  if (/^(\d)\1+$/.test(digits)) return true;
  const asc = "01234567890123456789";
  const desc = "98765432109876543210";
  if (asc.includes(digits) || desc.includes(digits)) return true;
  if (/^(\d{2})\1{2,}$/.test(digits)) return true;
  return false;
}

export const PhoneScreen = () => {
  const navigate = useNavigate();
  const [dialCode, setDialCode] = useState("");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 7 || digits.length > 15) {
      setError("Enter a valid phone number (7–15 digits).");
      return;
    }
    if (isFakePhoneDigits(digits)) {
      setError("Please enter your real phone number.");
      return;
    }
    setError("");
    setSubmitting(true);
    const fullNumber = dialCode ? `${dialCode}${digits}` : digits;

    try {
      const { data } = await api.post("/v1/auth/lite-signin", { phone: fullNumber });
      const token = data?.data?.token;
      const user = data?.data?.user;
      if (token) localStorage.setItem("token", token);
      if (user) localStorage.setItem("user", JSON.stringify(user));
      localStorage.setItem(PHONE_KEY, fullNumber);
      navigate("/home", { replace: true });
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        "Could not sign in right now. Please try again.";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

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

          {error && <p className="phone-error">{error}</p>}

          <button type="submit" className="phone-submit-btn" disabled={submitting}>
            <span>{submitting ? "Continuing..." : "Continue"}</span>
            {!submitting && <ArrowRight size={17} />}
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
