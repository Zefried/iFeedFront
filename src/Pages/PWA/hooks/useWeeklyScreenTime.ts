import { useEffect, useState } from "react";

const STORAGE_KEY = "ifeed_weekly_time_v1";
const DAY_KEYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

type DayKey = (typeof DAY_KEYS)[number];

interface WeeklyTimeStore {
  weekStart: string;
  seconds: Record<DayKey, number>;
}

function getMondayKey(d = new Date()): string {
  const date = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const jsDay = date.getDay(); // 0=Sun..6=Sat
  const diff = jsDay === 0 ? -6 : 1 - jsDay;
  date.setDate(date.getDate() + diff);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate()
  ).padStart(2, "0")}`;
}

function getTodayDayKey(d = new Date()): DayKey {
  const jsDay = d.getDay();
  return DAY_KEYS[jsDay === 0 ? 6 : jsDay - 1];
}

function emptySeconds(): Record<DayKey, number> {
  return { mon: 0, tue: 0, wed: 0, thu: 0, fri: 0, sat: 0, sun: 0 };
}

export function readWeeklyTime(): WeeklyTimeStore {
  const currentWeek = getMondayKey();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as WeeklyTimeStore;
      if (parsed?.weekStart === currentWeek && parsed.seconds) {
        return {
          weekStart: currentWeek,
          seconds: { ...emptySeconds(), ...parsed.seconds },
        };
      }
    }
  } catch {
    // ignore corrupt storage
  }
  return { weekStart: currentWeek, seconds: emptySeconds() };
}

function writeWeeklyTime(store: WeeklyTimeStore) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore quota error
  }
}

export function useTrackScreenTime() {
  useEffect(() => {
    let lastTick = Date.now();

    const flush = () => {
      if (document.visibilityState !== "visible") {
        lastTick = Date.now();
        return;
      }
      const now = Date.now();
      const deltaSec = Math.floor((now - lastTick) / 1000);
      if (deltaSec <= 0) return;
      lastTick = now;

      const store = readWeeklyTime();
      const today = getTodayDayKey();
      store.seconds[today] = (store.seconds[today] || 0) + Math.min(deltaSec, 60);
      writeWeeklyTime(store);
    };

    const timer = window.setInterval(flush, 15_000);
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush();
      else lastTick = Date.now();
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("beforeunload", flush);
    return () => {
      flush();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("beforeunload", flush);
    };
  }, []);
}

export function useWeeklyScreenTimeSnapshot(active: boolean) {
  const [store, setStore] = useState<WeeklyTimeStore>(() => readWeeklyTime());

  useEffect(() => {
    if (!active) return;
    setStore(readWeeklyTime());
  }, [active]);

  const todayKey = getTodayDayKey();
  const days = DAY_KEYS.map((key, idx) => {
    const secs = store.seconds[key] || 0;
    return {
      key,
      label: DAY_LABELS[idx],
      seconds: secs,
      minutes: Math.round(secs / 60),
      isToday: key === todayKey,
    };
  });

  const totalSeconds = days.reduce((sum, d) => sum + d.seconds, 0);
  return {
    days,
    totalMinutes: Math.max(totalSeconds > 0 ? 1 : 0, Math.round(totalSeconds / 60)),
  };
}
