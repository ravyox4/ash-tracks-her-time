/**
 * Times are stored as "wall-clock minutes": minutes since 1970-01-01 00:00 on
 * the user's own clock, ignoring time zones. 9:00 stays 9:00 across daylight
 * saving changes and travel, and every day is exactly 1440 minutes long.
 */
export const DAY = 1440;

export const toMin = (d: Date) =>
  Date.UTC(
    d.getFullYear(),
    d.getMonth(),
    d.getDate(),
    d.getHours(),
    d.getMinutes(),
  ) / 60000;

export const nowMin = () => toMin(new Date());

/** The tracking day a minute belongs to, for days that begin at `startHour`. */
export const dayOf = (min: number, startHour: number) =>
  Math.floor((min - startHour * 60) / DAY);

export const dayStart = (day: number, startHour: number) =>
  day * DAY + startHour * 60;

/** Monday = 0 … Sunday = 6. */
export const weekdayOf = (day: number) => (((day + 3) % 7) + 7) % 7;

const pad = (n: number) => String(n).padStart(2, "0");
const utc = (day: number) => new Date(day * DAY * 60000);

/** 27.12 */
export const fmtDay = (day: number) => {
  const d = utc(day);
  return `${pad(d.getUTCDate())}.${pad(d.getUTCMonth() + 1)}`;
};

/** 2026-12-27 */
export const isoDay = (day: number) => utc(day).toISOString().slice(0, 10);

export const parseIsoDay = (iso: string) => {
  const t = Date.parse(`${iso}T00:00:00Z`);
  return Number.isNaN(t) ? null : t / 60000 / DAY;
};

export const yearOf = (day: number) => utc(day).getUTCFullYear();
export const monthOf = (day: number) => utc(day).getUTCMonth();
export const firstDayOfYear = (year: number) =>
  Date.UTC(year, 0, 1) / 60000 / DAY;

/** Minutes of a day → 09:30 */
export const fmtClock = (min: number) => {
  const m = ((min % DAY) + DAY) % DAY;
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
};

export const parseClock = (value: string): number | null => {
  const m = /^(\d{1,2})(?::(\d{2}))?(?::\d{2})?$/.exec(value.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2] ?? 0);
  return h > 24 || min > 59 || (h === 24 && min > 0) ? null : h * 60 + min;
};

/** 95 → "1h 35m" */
export const fmtDuration = (min: number) => {
  const total = Math.round(min);
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (!h) return `${m}m`;
  return m ? `${h.toLocaleString("en")}h ${m}m` : `${h.toLocaleString("en")}h`;
};

/** Compact hours for headline numbers: 1,243h or 7.5h */
export const fmtHours = (min: number) => {
  const h = min / 60;
  return `${(h >= 100 ? Math.round(h) : Math.round(h * 10) / 10).toLocaleString("en")}h`;
};
