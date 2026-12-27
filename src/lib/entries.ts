import { DAY, dayOf } from "./time";

/** A tracked stretch of time: from minute `s` up to minute `e`, in category `c`. */
export type Entry = { s: number; e: number; c: string };

/** Sort, and join neighbours that touch and share a category. */
function normalise(list: Entry[]): Entry[] {
  const out: Entry[] = [];
  for (const x of [...list].sort((a, b) => a.s - b.s)) {
    const last = out[out.length - 1];
    if (last && last.c === x.c && last.e === x.s) {
      out[out.length - 1] = { ...last, e: x.e };
    } else out.push(x);
  }
  return out;
}

export type Paint = { s: number; e: number; c: string | null };

/** Paint ranges over whatever is there. A null category erases. */
export function paint(entries: Entry[], ranges: Paint[]): Entry[] {
  let list = entries;
  for (const { s, e, c } of ranges) {
    if (e <= s) continue;
    const next: Entry[] = [];
    for (const x of list) {
      if (x.e <= s || x.s >= e) next.push(x);
      else {
        if (x.s < s) next.push({ ...x, e: s });
        if (x.e > e) next.push({ ...x, s: e });
      }
    }
    if (c) next.push({ s, e, c });
    list = next;
  }
  return normalise(list);
}

/** Add `c` between `s` and `e`, only where nothing is tracked yet. */
export function fillGaps(
  entries: Entry[],
  s: number,
  e: number,
  c: string,
): Entry[] {
  const added: Entry[] = [];
  let at = s;
  for (const x of entries) {
    if (x.e <= at) continue;
    if (x.s >= e) break;
    if (x.s > at) added.push({ s: at, e: x.s, c });
    at = x.e;
  }
  if (at < e) added.push({ s: at, e, c });
  return added.length ? normalise([...entries, ...added]) : entries;
}

export function clip(entries: Entry[], from: number, to: number): Entry[] {
  const out: Entry[] = [];
  for (const x of entries) {
    if (x.e <= from || x.s >= to) continue;
    out.push(
      x.s >= from && x.e <= to
        ? x
        : { ...x, s: Math.max(x.s, from), e: Math.min(x.e, to) },
    );
  }
  return out;
}

export const sum = (entries: Entry[]) =>
  entries.reduce((n, x) => n + x.e - x.s, 0);

export function totals(entries: Entry[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const x of entries) out[x.c] = (out[x.c] ?? 0) + x.e - x.s;
  return out;
}

/** Minutes per tracking day. */
export function byDay(entries: Entry[], startHour: number) {
  const out = new Map<number, number>();
  const off = startHour * 60;
  for (const x of entries) {
    let at = x.s;
    while (at < x.e) {
      const day = dayOf(at, startHour);
      const end = Math.min(x.e, (day + 1) * DAY + off);
      out.set(day, (out.get(day) ?? 0) + end - at);
      at = end;
    }
  }
  return out;
}

/** Minutes per clock hour, 0–23. */
export function byHour(entries: Entry[]): number[] {
  const out = Array<number>(24).fill(0);
  for (const x of entries) {
    let at = x.s;
    while (at < x.e) {
      const slot = Math.floor(at / 60);
      const end = Math.min(x.e, (slot + 1) * 60);
      out[((slot % 24) + 24) % 24] += end - at;
      at = end;
    }
  }
  return out;
}

/** The category with the most minutes, or null. */
export function dominant(entries: Entry[]): string | null {
  let best: string | null = null;
  let max = 0;
  for (const [c, n] of Object.entries(totals(entries))) {
    if (n > max) [best, max] = [c, n];
  }
  return best;
}

export type Routine = {
  id: string;
  c: string;
  /** Minutes of the day. An end at or before the start runs into the next day. */
  start: number;
  end: number;
  /** Monday = 0 … Sunday = 6, the day the routine starts on. */
  days: number[];
};

/** Fill gaps between two moments from a set of routines. */
export function applyRoutines(
  entries: Entry[],
  routines: Routine[],
  from: number,
  to: number,
): Entry[] {
  let out = entries;
  for (const r of routines) {
    const length = r.end > r.start ? r.end - r.start : r.end - r.start + DAY;
    for (let d = Math.floor(from / DAY) - 1; d <= Math.floor(to / DAY); d++) {
      if (!r.days.includes((((d + 3) % 7) + 7) % 7)) continue;
      const s = Math.max(from, d * DAY + r.start);
      const e = Math.min(to, d * DAY + r.start + length);
      if (e > s) out = fillGaps(out, s, e, r.c);
    }
  }
  return out;
}
