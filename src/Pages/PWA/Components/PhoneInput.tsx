import React from "react";
import { COUNTRY_DIAL_OPTIONS } from "../utils/countryCodes";
import "./PhoneInput.css";

interface PhoneInputProps {
  dialCode: string;
  onDialCodeChange: (dialCode: string) => void;
  phone: string;
  onPhoneChange: (digits: string) => void;
  autoFocus?: boolean;
}

export const PhoneInput: React.FC<PhoneInputProps> = ({
  dialCode,
  onDialCodeChange,
  phone,
  onPhoneChange,
  autoFocus = false,
}) => {
  return (
    <div className="pwa-phone-input-row">
      <select
        className="pwa-dial-select"
        value={dialCode}
        onChange={(e) => onDialCodeChange(e.target.value)}
        aria-label="Country code"
      >
        <option value="">Code</option>
        {COUNTRY_DIAL_OPTIONS.map((c) => (
          <option key={`${c.code}-${c.dialCode}`} value={c.dialCode}>
            {c.code} {c.dialCode}
          </option>
        ))}
      </select>

      <span className="pwa-phone-divider" aria-hidden="true" />

      <input
        type="tel"
        inputMode="numeric"
        maxLength={15}
        placeholder="Phone number"
        className="pwa-phone-field"
        value={phone}
        onChange={(e) => onPhoneChange(e.target.value.replace(/\D/g, "").slice(0, 15))}
        autoFocus={autoFocus}
      />
    </div>
  );
};

export default PhoneInput;
