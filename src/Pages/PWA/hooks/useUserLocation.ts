import { useCallback, useState } from "react";
import { getDialCodeByCountry } from "../utils/countryCodes";

export interface UserLocationData {
  city: string;
  state: string;
  country: string;
  countryCode: string;
  dialCode: string;
  updatedAt: string;
}

const LOCATION_KEY = "pwa_user_location";

function readCachedLocation(): UserLocationData | null {
  try {
    const raw = localStorage.getItem(LOCATION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UserLocationData;
    return parsed?.countryCode ? parsed : null;
  } catch {
    return null;
  }
}

export function useUserLocation() {
  const [location, setLocation] = useState<UserLocationData | null>(readCachedLocation);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const requestLocation = useCallback(async (): Promise<UserLocationData | null> => {
    if (!("geolocation" in navigator)) {
      setError("Location is not supported on this device.");
      return null;
    }

    setLoading(true);
    setError("");

    try {
      const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: false,
          timeout: 8000,
          maximumAge: 300_000,
        });
      });

      const { latitude, longitude } = pos.coords;
      const res = await fetch(
        `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
      );
      if (!res.ok) throw new Error("Failed to resolve location.");
      const data = (await res.json()) as {
        city?: string;
        locality?: string;
        principalSubdivision?: string;
        countryName?: string;
        countryCode?: string;
      };

      const countryCode = (data.countryCode || "").toUpperCase();
      const next: UserLocationData = {
        city: data.city || data.locality || "",
        state: data.principalSubdivision || "",
        country: data.countryName || "",
        countryCode,
        dialCode: getDialCodeByCountry(countryCode),
        updatedAt: new Date().toISOString(),
      };

      localStorage.setItem(LOCATION_KEY, JSON.stringify(next));
      setLocation(next);
      return next;
    } catch {
      setError("Location skipped — you can still continue with your number.");
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const clearLocation = useCallback(() => {
    localStorage.removeItem(LOCATION_KEY);
    setLocation(null);
    setError("");
  }, []);

  return { location, loading, error, requestLocation, clearLocation };
}
