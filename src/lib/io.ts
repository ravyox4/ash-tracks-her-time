import type { Entry } from "./entries";
import { totals } from "./entries";
import type { Category, State } from "./store";
import {
  DAY,
  fmtClock,
  fmtDuration,
  isoDay,
  nowMin,
  parseClock,
} from "./time";

export type Row = { s: number; e: number; name: string };
type Cell = string | number | boolean | Date | null | undefined;

/* ---------- reading ---------- */

export function parseCsv(text: string): string[][] {
  const src = text.replace(/^\uFEFF/, "");
  const firstLine = src.split(/\r?\n/, 1)[0];
  const sep = [",", ";", "\t"].reduce((a, b) =>
    firstLine.split(b).length > firstLine.split(a).length ? b : a,
  );
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch !== '"') cell += ch;
      else if (src[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = false;
    } else if (ch === '"') quoted = true;
    else if (ch === sep) {
      row.push(cell);
      cell = "";
    } else if (ch === "\n") {
      rows.push([...row, cell.replace(/\r$/, "")]);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell || row.length) rows.push([...row, cell]);
  return rows;
}

function toDay(cell: Cell): number | null {
  if (cell instanceof Date) return Math.floor(cell.getTime() / 60000 / DAY);
  const text = String(cell ?? "").trim();
  let y: number, m: number, d: number;
  let match = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(text);
  if (match) [y, m, d] = match.slice(1).map(Number);
  else {
    match = /^(\d{1,2})[./](\d{1,2})(?:[./](\d{4}|\d{2})?)?$/.exec(text);
    if (!match) return null;
    [d, m] = [Number(match[1]), Number(match[2])];
    // 12/27/2026 can only be month first.
    if (m > 12 && text.includes("/")) [d, m] = [m, d];
    const now = new Date();
    y = Number(match[3] ?? now.getFullYear());
    if (y < 100) y += 2000;
    // Without a year, assume the most recent such date.
    if (!match[3] && Date.UTC(y, m - 1, d) > now.getTime() + 864e5) y--;
  }
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null;
  return date.getTime() / 60000 / DAY;
}

function toClock(cell: Cell): number | null {
  if (cell instanceof Date) return cell.getUTCHours() * 60 + cell.getUTCMinutes();
  // Excel stores times as a fraction of a day.
  if (typeof cell === "number" && cell > 0 && cell < 1)
    return Math.round(cell * DAY);
  return parseClock(String(cell ?? ""));
}

const text = (cell: Cell) => String(cell ?? "").trim().slice(0, 60);

/**
 * Understands two layouts:
 *  - a list with Date, Start, End and Category columns (what this app exports)
 *  - a grid with dates down the side and hours across the top
 */
export function parseTable(table: Cell[][]): { rows: Row[]; skipped: number } | null {
  const find = (row: Cell[], names: string[]) =>
    row.findIndex((c) => names.includes(text(c).toLowerCase()));

  for (let h = 0; h < Math.min(table.length, 10); h++) {
    const head = table[h];
    const col = {
      date: find(head, ["date", "datum", "day", "tag"]),
      start: find(head, ["start", "from", "von", "beginn"]),
      end: find(head, ["end", "to", "bis", "ende"]),
      cat: find(head, ["category", "kategorie", "activity", "aktivität"]),
    };
    if (Object.values(col).every((i) => i >= 0)) {
      const rows: Row[] = [];
      let skipped = 0;
      for (const r of table.slice(h + 1)) {
        if (r.every((c) => !text(c))) continue;
        const day = toDay(r[col.date]);
        const start = toClock(r[col.start]);
        const end = toClock(r[col.end]);
        const name = text(r[col.cat]);
        if (day === null || start === null || end === null || !name) {
          skipped++;
          continue;
        }
        const s = day * DAY + start;
        const e = day * DAY + end + (end <= start ? DAY : 0);
        rows.push({ s, e, name });
      }
      return rows.length ? { rows, skipped } : null;
    }

    const hours = head.flatMap((c, i) => {
      const clock = text(c) ? toClock(c) : null;
      return clock === null ? [] : [{ i, at: clock }];
    });
    if (hours.length >= 6) {
      for (let k = 1; k < hours.length; k++)
        while (hours[k].at <= hours[k - 1].at) hours[k].at += DAY;
      const rows: Row[] = [];
      let skipped = 0;
      for (const r of table.slice(h + 1)) {
        if (r.every((c) => !text(c))) continue;
        const day =
          r.slice(0, hours[0].i).map(toDay).find((d) => d !== null) ?? null;
        if (day === null) {
          skipped++;
          continue;
        }
        hours.forEach(({ i, at }, k) => {
          const name = text(r[i]);
          if (!name) return;
          const size =
            k + 1 < hours.length ? hours[k + 1].at - at : at - hours[k - 1].at;
          rows.push({ s: day * DAY + at, e: day * DAY + at + size, name });
        });
      }
      return rows.length ? { rows, skipped } : null;
    }
  }
  return null;
}

export type FileResult =
  | { kind: "rows"; rows: Row[]; skipped: number }
  | { kind: "backup"; data: unknown }
  | null;

export async function readFile(file: File): Promise<FileResult> {
  const ext = file.name.split(".").pop()?.toLowerCase();
  if (ext === "json") {
    return { kind: "backup", data: JSON.parse(await file.text()) };
  }
  let tables: Cell[][][];
  if (ext === "xlsx") {
    const { default: readXlsx } = await import("read-excel-file/browser");
    tables = (await readXlsx(file)).map((sheet) => sheet.data as Cell[][]);
  } else if (ext === "html" || ext === "htm") {
    // DOMParser never runs scripts or loads anything from the file.
    const doc = new DOMParser().parseFromString(await file.text(), "text/html");
    tables = [...doc.querySelectorAll("table")].map((t) =>
      [...t.rows].map((r) => [...r.cells].map((c) => c.textContent ?? "")),
    );
  } else tables = [parseCsv(await file.text())];

  const found = tables.map(parseTable).filter((x) => x !== null);
  if (!found.length) return null;
  return {
    kind: "rows",
    rows: found.flatMap((f) => f.rows),
    skipped: found.reduce((n, f) => n + f.skipped, 0),
  };
}

/* ---------- writing ---------- */

export function download(data: Blob | string, name: string) {
  const url = typeof data === "string" ? data : URL.createObjectURL(data);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  if (typeof data !== "string") setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export const fileName = (ext: string) =>
  `time-tracker-${isoDay(Math.floor(nowMin() / DAY))}.${ext}`;

/** One row per entry, split at midnight so each has a single date. */
function listRows(entries: Entry[], categories: Category[]) {
  const names = new Map(categories.map((c) => [c.id, c]));
  return entries.flatMap((x) => {
    const out = [];
    for (let s = x.s; s < x.e; ) {
      const day = Math.floor(s / DAY);
      const e = Math.min(x.e, (day + 1) * DAY);
      out.push({
        date: isoDay(day),
        start: fmtClock(s),
        end: fmtClock(e),
        cat: names.get(x.c)!,
        minutes: e - s,
      });
      s = e;
    }
    return out;
  });
}

export function toCsv({ entries, categories }: State) {
  const quote = (v: string) => (/[",\n;]/.test(v) ? `"${v.replaceAll('"', '""')}"` : v);
  return [
    "Date,Start,End,Category,Minutes",
    ...listRows(entries, categories).map((r) =>
      [r.date, r.start, r.end, quote(r.cat.name), r.minutes].join(","),
    ),
  ].join("\r\n");
}

export function toHtml({ entries, categories }: State) {
  const esc = (v: string) =>
    v.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  const dot = (c: Category) =>
    `<i style="background:${c.color}"></i>${esc(c.name)}`;
  const sums = totals(entries);
  const summary = categories
    .filter((c) => sums[c.id])
    .sort((a, b) => sums[b.id] - sums[a.id])
    .map((c) => `<tr><td>${dot(c)}</td><td>${fmtDuration(sums[c.id])}</td></tr>`);
  const rows = listRows(entries, categories).map(
    (r) =>
      `<tr><td>${r.date}</td><td>${r.start}</td><td>${r.end}</td><td>${dot(r.cat)}</td><td>${r.minutes}</td></tr>`,
  );
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>Time tracker export</title>
<style>body{font:16px/1.5 system-ui,sans-serif;max-width:760px;margin:40px auto;padding:0 16px;color:#2a1626}
table{border-collapse:collapse;width:100%;margin:16px 0 40px}td,th{text-align:left;padding:6px 10px;border-bottom:1px solid #eadfe6}
i{display:inline-block;width:12px;height:12px;border-radius:4px;margin-right:8px}</style>
<h1>Time tracker export</h1><h2>Totals</h2><table>${summary.join("")}</table>
<h2>Entries</h2><table><tr><th>Date</th><th>Start</th><th>End</th><th>Category</th><th>Minutes</th></tr>
${rows.join("\n")}</table></html>`;
}
