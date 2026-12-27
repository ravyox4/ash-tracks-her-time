"use client";

import { useMemo, useSyncExternalStore } from "react";
import {
  applyRoutines,
  paint,
  type Entry,
  type Paint,
  type Routine,
} from "./entries";
import { makeSample } from "./sample";
import { nowMin, toMin } from "./time";

export type Category = { id: string; name: string; color: string };
export type Goal = {
  id: string;
  c: string;
  hours: number;
  period: "day" | "week";
};
export type Settings = {
  theme: "light" | "dark";
  lang: "en" | "de";
  look: "blocks" | "stars" | "line";
  /** Minutes per grid cell. */
  slot: 60 | 30 | 15;
  /** Hour the day begins at, 0–23. */
  dayStart: number;
};
export type State = {
  v: 1;
  categories: Category[];
  entries: Entry[];
  routines: Routine[];
  goals: Goal[];
  /** `at` is a real timestamp in milliseconds. */
  timer: { c: string; at: number } | null;
  /** Routines have been applied up to this minute. */
  cursor: number;
  settings: Settings;
};

export const PALETTE = [
  "#5EA3F2",
  "#F19FF5",
  "#FFCB3D",
  "#E53A12",
  "#9BE58A",
  "#4FD0EC",
  "#2FD0BC",
  "#C800C8",
  "#F5926B",
  "#A48AF0",
  "#FF6FAE",
  "#B7C94A",
  "#8A94A6",
  "#C98B5E",
];

const DEFAULT_NAMES = [
  "Sleep",
  "Work",
  "Exercise",
  "Dating",
  "Friends",
  "Family",
  "Hobbies",
  "Relaxation",
  "Eat, transport, getting ready",
  "Travel",
];

export const uid = () => Math.random().toString(36).slice(2, 10);

export const emptyState = (): State => ({
  v: 1,
  categories: DEFAULT_NAMES.map((name, i) => ({
    id: name.split(/\W/)[0].toLowerCase(),
    name,
    color: PALETTE[i],
  })),
  entries: [],
  routines: [],
  goals: [],
  timer: null,
  cursor: nowMin(),
  settings: {
    theme: "dark",
    lang: "en",
    look: "blocks",
    slot: 60,
    dayStart: 6,
  },
});

/* ---------- reading data we did not just write ---------- */

const isObj = (x: unknown): x is Record<string, unknown> =>
  typeof x === "object" && x !== null && !Array.isArray(x);
const list = (x: unknown) => (Array.isArray(x) ? x.filter(isObj) : []);
const int = (x: unknown, lo: number, hi: number): x is number =>
  Number.isInteger(x) && (x as number) >= lo && (x as number) <= hi;
const oneOf = <T,>(x: unknown, options: readonly T[], fallback: T): T =>
  options.includes(x as T) ? (x as T) : fallback;

/** Returns a valid state from saved or imported JSON, or null if it isn't one. */
export function sanitise(raw: unknown): State | null {
  if (!isObj(raw) || !Array.isArray(raw.categories)) return null;
  if (!Array.isArray(raw.entries)) return null;
  const base = emptyState();
  const seen = new Set<string>();
  const categories = list(raw.categories).flatMap((c): Category[] => {
    if (typeof c.id !== "string" || typeof c.name !== "string") return [];
    if (!c.id || seen.has(c.id)) return [];
    seen.add(c.id);
    const color =
      typeof c.color === "string" && /^#[0-9a-f]{6}$/i.test(c.color)
        ? c.color
        : PALETTE[seen.size % PALETTE.length];
    return [{ id: c.id, name: c.name.slice(0, 60), color }];
  });
  if (!categories.length) return null;
  const known = (id: unknown): id is string =>
    typeof id === "string" && seen.has(id);
  const MAX = 1e9;
  const entries = mergeSorted(
    list(raw.entries).flatMap((x): Entry[] =>
      known(x.c) && int(x.s, 0, MAX) && int(x.e, 0, MAX) && x.e > x.s
        ? [{ s: x.s, e: x.e, c: x.c }]
        : [],
    ),
  );
  const s = isObj(raw.settings) ? raw.settings : {};
  const timer = isObj(raw.timer) ? raw.timer : null;
  return {
    v: 1,
    categories,
    entries,
    routines: list(raw.routines).flatMap((r): Routine[] =>
      known(r.c) &&
      int(r.start, 0, 1440) &&
      int(r.end, 0, 1440) &&
      Array.isArray(r.days)
        ? [
            {
              id: uid(),
              c: r.c,
              start: r.start,
              end: r.end,
              days: r.days.filter((d) => int(d, 0, 6)),
            },
          ]
        : [],
    ),
    goals: list(raw.goals).flatMap((g): Goal[] =>
      known(g.c) &&
      typeof g.hours === "number" &&
      g.hours > 0 &&
      g.hours <= 168
        ? [
            {
              id: uid(),
              c: g.c,
              hours: g.hours,
              period: oneOf(g.period, ["day", "week"] as const, "day"),
            },
          ]
        : [],
    ),
    timer:
      timer &&
      known(timer.c) &&
      typeof timer.at === "number" &&
      timer.at > 0 &&
      timer.at <= Date.now()
        ? { c: timer.c, at: timer.at }
        : null,
    cursor: int(raw.cursor, 0, MAX)
      ? Math.min(raw.cursor, base.cursor)
      : base.cursor,
    settings: {
      theme: oneOf(s.theme, ["light", "dark"] as const, "dark"),
      lang: oneOf(s.lang, ["en", "de"] as const, "en"),
      look: oneOf(s.look, ["blocks", "stars", "line"] as const, "blocks"),
      slot: oneOf(s.slot, [60, 30, 15] as const, 60),
      dayStart: int(s.dayStart, 0, 23) ? s.dayStart : 6,
    },
  };
}

/** Sort entries and drop any overlap, keeping the earlier one. */
function mergeSorted(entries: Entry[]): Entry[] {
  const out: Entry[] = [];
  let at = -Infinity;
  for (const x of entries.sort((a, b) => a.s - b.s)) {
    if (x.e <= at) continue;
    out.push(x.s < at ? { ...x, s: at } : x);
    at = x.e;
  }
  return out;
}

/* ---------- the store ---------- */

const KEY = "ash-tracker";
let real: State | null = null;
/** While set, this throwaway state is shown and nothing is saved. */
let sample: State | null = null;
let saveError = false;

type Snapshot = Pick<
  State,
  "categories" | "entries" | "routines" | "goals" | "cursor"
>;
let past: Snapshot[] = [];

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function read(): State {
  const text = localStorage.getItem(KEY);
  if (!text) return emptyState();
  try {
    const state = sanitise(JSON.parse(text));
    if (state) return state;
  } catch {}
  // Never overwrite something we could not read: keep a copy.
  localStorage.setItem(`${KEY}-unreadable-${Date.now()}`, text);
  return emptyState();
}

function get(): State {
  if (typeof window === "undefined") throw new Error("Client only");
  real ??= read();
  return sample ?? real;
}

function commit(next: State) {
  if (sample) sample = next;
  else {
    real = next;
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
      saveError = false;
    } catch {
      saveError = true;
    }
  }
  emit();
}

/** Change tracked data, and remember the previous version for undo. */
function edit(change: Partial<State>) {
  const { categories, entries, routines, goals, cursor } = get();
  past = [
    ...past.slice(-49),
    { categories, entries, routines, goals, cursor },
  ];
  commit({ ...get(), ...change });
}

function subscribe(listener: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    real = read();
    past = [];
    emit();
  };
  if (!listeners.size) window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
    // Another listener still needs cross-tab updates.
    if (listeners.size) window.addEventListener("storage", onStorage);
  };
}

export const actions = {
  paint: (ranges: Paint[]) =>
    ranges.length && edit({ entries: paint(get().entries, ranges) }),

  undo() {
    const last = past.pop();
    if (!last) return false;
    commit({ ...get(), ...last });
    return true;
  },

  setSettings(change: Partial<Settings>) {
    // Preferences are kept even if they are changed while viewing sample data.
    if (sample) {
      sample = { ...sample, settings: { ...sample.settings, ...change } };
      const shown = sample;
      sample = null;
      commit({ ...get(), settings: { ...get().settings, ...change } });
      sample = shown;
      emit();
    } else commit({ ...get(), settings: { ...get().settings, ...change } });
  },

  startTimer(c: string) {
    if (get().timer) actions.stopTimer();
    commit({ ...get(), timer: { c, at: Date.now() } });
  },

  /** Saves the timed stretch, rounded to whole minutes (at least one). */
  stopTimer() {
    const { timer, entries } = get();
    if (!timer) return 0;
    const s = toMin(new Date(timer.at));
    const e = Math.max(s + 1, nowMin());
    edit({ timer: null, entries: paint(entries, [{ s, e, c: timer.c }]) });
    return e - s;
  },

  discardTimer: () => commit({ ...get(), timer: null }),

  saveCategory(cat: Category) {
    const { categories } = get();
    edit({
      categories: categories.some((c) => c.id === cat.id)
        ? categories.map((c) => (c.id === cat.id ? cat : c))
        : [...categories, cat],
    });
  },

  deleteCategory(id: string) {
    const s = get();
    edit({
      categories: s.categories.filter((c) => c.id !== id),
      entries: s.entries.filter((x) => x.c !== id),
      routines: s.routines.filter((r) => r.c !== id),
      goals: s.goals.filter((g) => g.c !== id),
      ...(s.timer?.c === id ? { timer: null } : {}),
    });
  },

  addGoal: (g: Omit<Goal, "id">) =>
    edit({ goals: [...get().goals, { ...g, id: uid() }] }),
  deleteGoal: (id: string) =>
    edit({ goals: get().goals.filter((g) => g.id !== id) }),

  addRoutine: (r: Omit<Routine, "id">) =>
    edit({
      routines: [...get().routines, { ...r, id: uid() }],
      cursor: nowMin(),
    }),
  deleteRoutine: (id: string) =>
    edit({ routines: get().routines.filter((r) => r.id !== id) }),

  /** Fill empty time from routines, on request. Returns the minutes added. */
  fillFromRoutines(from: number, to: number) {
    const { entries, routines } = get();
    const next = applyRoutines(entries, routines, from, to);
    if (next === entries) return 0;
    const size = (l: Entry[]) => l.reduce((n, x) => n + x.e - x.s, 0);
    edit({ entries: next });
    return size(next) - size(entries);
  },

  /** Log routines as their time passes. Each minute is only ever filled once. */
  tick() {
    if (sample) return;
    const s = get();
    const now = nowMin();
    if (now <= s.cursor) return;
    if (!s.routines.length) {
      // Nothing to log, so there is no need to write to storage.
      real = { ...s, cursor: now };
      return;
    }
    commit({
      ...s,
      entries: applyRoutines(s.entries, s.routines, s.cursor, now),
      cursor: now,
    });
  },

  /** Merge imported rows, creating any categories that don't exist yet. */
  importRows(rows: { s: number; e: number; name: string }[]) {
    const categories = [...get().categories];
    const ids = new Map(categories.map((c) => [c.name.toLowerCase(), c.id]));
    const ranges = rows.map(({ s, e, name }) => {
      const key = name.toLowerCase();
      let id = ids.get(key);
      if (!id) {
        id = uid();
        ids.set(key, id);
        const used = new Set(categories.map((c) => c.color));
        const color =
          PALETTE.find((p) => !used.has(p)) ??
          PALETTE[categories.length % PALETTE.length];
        categories.push({ id, name, color });
      }
      return { s, e, c: id };
    });
    edit({ categories, entries: paint(get().entries, ranges) });
  },

  restore(state: State) {
    // The current timer and preferences of the backup both come along.
    edit(state);
  },

  clearAll: () => edit({ entries: [], goals: [], routines: [], timer: null }),

  showSample() {
    const { categories, settings } = { ...emptyState(), settings: get().settings };
    past = [];
    sample = { ...emptyState(), ...makeSample(categories), settings };
    emit();
  },
  hideSample() {
    past = [];
    sample = null;
    emit();
  },
};

const nothing = () => null;

/** The current state, or null on the server and during hydration. */
export const useStore = () =>
  useSyncExternalStore<State | null>(subscribe, get, nothing);

export const useIsSample = () =>
  useSyncExternalStore(
    subscribe,
    () => sample !== null,
    () => false,
  );

export const useSaveError = () =>
  useSyncExternalStore(
    subscribe,
    () => saveError,
    () => false,
  );

/** The current state. Only for components rendered inside <Shell>. */
export function useApp(): State {
  const state = useStore();
  if (!state) throw new Error("useApp must be used inside <Shell>");
  return state;
}

/* A shared clock that re-renders its users once per interval. */
function subscribeClock(ms: number) {
  return (cb: () => void) => {
    const id = setInterval(cb, ms);
    return () => clearInterval(id);
  };
}
const everySecond = subscribeClock(1000);
const every5s = subscribeClock(5000);

/** Milliseconds, updating every second. */
export const useNowMs = () =>
  useSyncExternalStore(
    everySecond,
    () => Math.floor(Date.now() / 1000) * 1000,
    () => 0,
  );
/** Wall-clock minute, updating when the minute changes. */
export const useNowMin = () => useSyncExternalStore(every5s, nowMin, () => 0);

/** Entries including the timer that is running right now. */
export function useLiveEntries(): Entry[] {
  const { entries, timer } = useApp();
  const now = useNowMin();
  return useMemo(
    () =>
      timer
        ? paint(entries, [{ s: toMin(new Date(timer.at)), e: now, c: timer.c }])
        : entries,
    [entries, timer, now],
  );
}

export function useCategories() {
  const { categories } = useApp();
  return useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories],
  );
}

/** Black or white, whichever reads better on a colour. */
export function inkOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.19 ? "#1a1216" : "#ffffff";
}
