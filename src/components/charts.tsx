"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState, type PointerEvent } from "react";
import {
  CategorySelect,
  Chip,
  Dot,
  Panel,
  Segmented,
  setTip,
  tipProps,
  useWidth,
} from "@/components/bits";
import { dayLabel } from "@/components/time-grid";
import { Button } from "@/components/ui/button";
import { byDay, byHour, clip, sum, totals, type Entry } from "@/lib/entries";
import { useLang, useT } from "@/lib/i18n";
import {
  inkOn,
  useApp,
  useCategories,
  useNowMs,
  type Category,
} from "@/lib/store";
import {
  DAY,
  dayOf,
  dayStart,
  firstDayOfYear,
  fmtDay,
  fmtDuration,
  fmtHours,
  monthOf,
  weekdayOf,
  yearOf,
} from "@/lib/time";

export type ChartProps = {
  /** Entries inside the chosen range. */
  entries: Entry[];
  /** First and last tracking day of the range. */
  from: number;
  to: number;
};

type Ranked = { cat: Category; min: number };

/** Categories with time in them, biggest first. */
function useRanked(entries: Entry[]): Ranked[] {
  const cats = useCategories();
  return useMemo(
    () =>
      Object.entries(totals(entries))
        .flatMap(([id, min]) => {
          const cat = cats.get(id);
          return cat ? [{ cat, min }] : [];
        })
        .sort((a, b) => b.min - a.min),
    [entries, cats],
  );
}

const share = (n: number, all: number) =>
  `${((n / all) * 100).toFixed(n / all < 0.1 ? 1 : 0)}%`;

/** Mon … Sun in the current language. 5 January 1970 was a Monday. */
function useWeekdays() {
  const lang = useLang();
  return Array.from({ length: 7 }, (_, i) =>
    new Date((i + 4) * 864e5).toLocaleDateString(lang, {
      weekday: "short",
      timeZone: "UTC",
    }),
  );
}

/* 1 ---------------------------------------------------------------- */

export function LiveSeconds() {
  const { entries, timer } = useApp();
  const now = useNowMs();
  const t = useT();
  const saved = useMemo(() => sum(entries) * 60, [entries]);
  const seconds =
    saved + (timer ? Math.max(0, Math.floor((now - timer.at) / 1000)) : 0);
  return (
    <Panel>
      <p className="mb-3 flex items-center gap-2 text-sm text-muted-foreground">
        <span
          className="size-2 rounded-full bg-[#e53a12]"
          style={timer ? { animation: "pulse 1.5s infinite" } : undefined}
        />
        {timer
          ? t("Seconds of your life, tracked. Counting now.")
          : t("Seconds of your life, tracked")}
      </p>
      <p
        className="flex flex-wrap gap-x-3 gap-y-1"
        role="img"
        aria-label={seconds.toLocaleString("en")}
      >
        {seconds
          .toLocaleString("en")
          .split(",")
          .map((group, i) => (
            <span key={i} className="flex gap-1">
              {[...group].map((d, k) => (
                <span
                  key={k}
                  className="grid h-12 w-9 place-items-center rounded-lg bg-muted text-3xl font-bold tabular-nums"
                >
                  {d}
                </span>
              ))}
            </span>
          ))}
      </p>
    </Panel>
  );
}

/* 2 ---------------------------------------------------------------- */

export function Bars({ entries }: ChartProps) {
  const ranked = useRanked(entries);
  const t = useT();
  const max = ranked[0]?.min ?? 1;
  const all = sum(entries);
  return (
    <Panel title={t("Hours by category")}>
      <div className="grid gap-2.5">
        {ranked.map(({ cat, min }) => (
          <div
            key={cat.id}
            {...tipProps(cat.name, [
              { color: cat.color, value: fmtDuration(min), label: share(min, all) },
            ])}
            className="grid grid-cols-[minmax(0,8rem)_minmax(0,1fr)_3.75rem] items-center gap-3 rounded-md text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="leading-tight">{cat.name}</span>
            <span className="h-5 rounded-r-[4px] bg-muted">
              <span
                className="block h-full min-w-0.5 rounded-r-[4px]"
                style={{ width: `${(min / max) * 100}%`, background: cat.color }}
              />
            </span>
            <span className="text-right font-bold tabular-nums">{fmtHours(min)}</span>
          </div>
        ))}
      </div>
    </Panel>
  );
}

/* 3 ---------------------------------------------------------------- */

export function Donut({ entries }: ChartProps) {
  const ranked = useRanked(entries);
  const t = useT();
  const all = sum(entries);
  const arcs = ranked.map((r, i) => ({
    ...r,
    at: (ranked.slice(0, i).reduce((n, x) => n + x.min, 0) / all) * 100,
    size: (r.min / all) * 100,
  }));
  const gap = ranked.length > 1 ? 0.5 : 0;
  return (
    <Panel title={t("Share of your time")}>
      <div className="grid flex-1 place-content-center">
        <svg viewBox="0 0 200 200" className="mx-auto w-full max-w-72">
          {arcs.map(({ cat, min, at, size }) => (
            <circle
              key={cat.id}
              {...tipProps(cat.name, [
                { color: cat.color, value: fmtDuration(min), label: share(min, all) },
              ])}
              cx="100"
              cy="100"
              r="75"
              fill="none"
              stroke={cat.color}
              strokeWidth="42"
              pathLength={100}
              strokeDasharray={`${Math.max(size - gap, 0.3)} 100`}
              strokeDashoffset={-at}
              transform="rotate(-90 100 100)"
              pointerEvents="stroke"
              className="outline-none transition-opacity hover:opacity-80 focus-visible:opacity-70"
            />
          ))}
          <text x="100" y="99" textAnchor="middle" className="fill-foreground text-[24px] font-bold">
            {fmtHours(all)}
          </text>
          <text x="100" y="115" textAnchor="middle" className="fill-muted-foreground text-[11px]">
            {t("total")}
          </text>
        </svg>
      </div>
      <ul className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm">
        {ranked.map(({ cat }) => (
          <li key={cat.id} className="flex min-w-0 items-center gap-1.5">
            <Dot color={cat.color} />
            <span className="truncate">{cat.name}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/* 4 ---------------------------------------------------------------- */

const STAR = "50,8 62,36 93,39 69,59 77,89 50,73 23,89 31,59 7,39 38,36";

export function Stars({ entries }: ChartProps) {
  const ranked = useRanked(entries);
  const t = useT();
  const max = ranked[0]?.min ?? 1;
  return (
    <Panel title={t("Your constellation")}>
      <div className="flex flex-1 flex-wrap items-center justify-center gap-x-3 gap-y-1">
        {ranked.map(({ cat, min }, i) => {
          const size = Math.max(44, 190 * Math.sqrt(min / max));
          const inside = size > 105 && cat.name.length < 13;
          return (
            <div
              key={cat.id}
              {...tipProps(cat.name, [{ color: cat.color, value: fmtDuration(min) }])}
              className="grid place-items-center rounded-xl text-center text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring"
              style={{
                animation: `bob ${5 + (i % 4)}s ease-in-out ${-i * 1.3}s infinite`,
              }}
            >
              <svg
                viewBox="0 0 100 100"
                width={size}
                height={size}
                className="col-start-1 row-start-1"
                style={{ rotate: `${((i * 37) % 30) - 15}deg` }}
              >
                <polygon
                  points={STAR}
                  fill={cat.color}
                  stroke={cat.color}
                  strokeWidth="9"
                  strokeLinejoin="round"
                />
              </svg>
              <span
                className={
                  inside
                    ? "relative z-10 col-start-1 row-start-1 pt-1"
                    : "max-w-28 text-xs leading-tight"
                }
                style={inside ? { color: inkOn(cat.color) } : undefined}
              >
                {cat.name}
              </span>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

/* 5 ---------------------------------------------------------------- */

/** Picks one category, falling back to the biggest in range. */
function usePick(ranked: Ranked[]) {
  const [id, setId] = useState<string | null>(null);
  const cat = ranked.find((r) => r.cat.id === id)?.cat ?? ranked[0]?.cat;
  return [cat, setId] as const;
}

export function HourHistogram({ entries }: ChartProps) {
  const ranked = useRanked(entries);
  const [cat, pick] = usePick(ranked);
  const { settings } = useApp();
  const t = useT();
  const hours = byHour(entries.filter((x) => x.c === cat?.id));
  const max = Math.max(...hours, 1);
  if (!cat) return null;
  return (
    <Panel title={t("When you do it")}>
      <div className="mb-5 flex flex-wrap gap-1.5">
        {ranked.map((r) => (
          <Chip
            key={r.cat.id}
            cat={r.cat}
            active={r.cat.id === cat.id}
            onClick={() => pick(r.cat.id)}
          />
        ))}
      </div>
      <div className="mt-auto grid grid-cols-24 gap-0.5">
        {hours.map((_, i) => {
          const h = (settings.dayStart + i) % 24;
          return (
            <div
              key={h}
              {...tipProps(`${h}:00–${h + 1}:00`, [
                { color: cat.color, value: fmtDuration(hours[h]), label: cat.name },
              ])}
              className="group rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="flex h-36 items-end justify-center border-b">
                <div
                  className="w-full max-w-6 rounded-t-[4px] group-hover:opacity-80"
                  style={{
                    height: `${(hours[h] / max) * 100}%`,
                    background: cat.color,
                  }}
                />
              </div>
              <p className="pt-1 text-center text-[11px] text-muted-foreground tabular-nums">
                <span className={i % 3 ? "max-sm:invisible" : ""}>{h}</span>
              </p>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

/* 6 ---------------------------------------------------------------- */

export function Versus({ entries }: ChartProps) {
  const { categories } = useApp();
  const ranked = useRanked(entries);
  const cats = useCategories();
  const t = useT();
  const [picks, setPicks] = useState<{ a?: string; b?: string }>({});
  const valid = (id?: string) => (id && cats.has(id) ? id : undefined);
  const a = valid(picks.a) ?? ranked[0]?.cat.id ?? categories[0].id;
  const b =
    valid(picks.b) ??
    ranked.find((r) => r.cat.id !== a)?.cat.id ??
    categories.find((c) => c.id !== a)?.id ??
    a;
  const sums = totals(entries);
  const sides = [a, b].map((id) => ({ cat: cats.get(id)!, min: sums[id] ?? 0 }));
  const [big, small] = [...sides].sort((x, y) => y.min - x.min);
  const both = big.min + small.min;

  return (
    <Panel title={t("Head to head")}>
      <div className="mb-3 grid grid-cols-2 gap-2">
        <CategorySelect
          label={t("First category")}
          value={a}
          onChange={(id) => setPicks({ a: id, b })}
          className="w-full"
        />
        <CategorySelect
          label={t("Second category")}
          value={b}
          onChange={(id) => setPicks({ a, b: id })}
          className="w-full"
        />
      </div>
      <div className="flex justify-between text-3xl font-bold">
        {sides.map((s, i) => (
          <span key={i}>{fmtHours(s.min)}</span>
        ))}
      </div>
      <div className="mt-2 flex h-16 gap-0.5 overflow-hidden rounded-2xl bg-muted">
        {both > 0 &&
          sides.map((s, i) => (
            <div
              key={i}
              {...tipProps(s.cat.name, [
                { color: s.cat.color, value: fmtDuration(s.min) },
              ])}
              className="outline-none transition-[width] duration-500 focus-visible:opacity-80"
              style={{ width: `${(s.min / both) * 100}%`, background: s.cat.color }}
            />
          ))}
      </div>
      <p className="mt-3 text-center">
        {small.min === 0 || a === b
          ? t("Pick two categories you’ve tracked to compare them.")
          : t("{a} took {x}× as much time as {b}.", {
              a: big.cat.name,
              b: small.cat.name,
              x: (big.min / small.min).toFixed(1),
            })}
      </p>
    </Panel>
  );
}

/* 7 ---------------------------------------------------------------- */

export function YearHeatmap({ all, to }: { all: Entry[]; to: number }) {
  const { settings } = useApp();
  const lang = useLang();
  const t = useT();
  const ranked = useRanked(all);
  const [cat, pick] = usePick(ranked);
  const [year, setYear] = useState(yearOf(to));
  const id = cat?.id;
  const days = useMemo(
    () => byDay(all.filter((x) => x.c === id), settings.dayStart),
    [all, id, settings.dayStart],
  );
  if (!cat) return null;

  const first = firstDayOfYear(year);
  const last = firstDayOfYear(year + 1) - 1;
  const offset = weekdayOf(first);
  const list = Array.from({ length: last - first + 1 }, (_, i) => first + i);
  const max = Math.max(...list.map((d) => days.get(d) ?? 0), 1);
  const firstYear = yearOf(dayOf(all[0].s, settings.dayStart));

  return (
    <Panel
      title={t("Your year")}
      aside={
        <div className="flex items-center">
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("Earlier")}
            disabled={year <= firstYear}
            onClick={() => setYear(year - 1)}
          >
            <ChevronLeft aria-hidden />
          </Button>
          <span className="font-bold tabular-nums">{year}</span>
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("Later")}
            disabled={year >= yearOf(to)}
            onClick={() => setYear(year + 1)}
          >
            <ChevronRight aria-hidden />
          </Button>
        </div>
      }
    >
      <div className="mb-4 flex flex-wrap gap-1.5">
        {ranked.map((r) => (
          <Chip
            key={r.cat.id}
            cat={r.cat}
            active={r.cat.id === cat.id}
            onClick={() => pick(r.cat.id)}
          />
        ))}
      </div>
      <div className="overflow-x-auto pb-1">
        <div className="grid min-w-[760px] grid-flow-col grid-rows-[auto_repeat(7,auto)] gap-[3px]">
          {list.map((d) => {
            const min = days.get(d) ?? 0;
            const newMonth = d === first || monthOf(d) !== monthOf(d - 1);
            const col = Math.floor((d - first + offset) / 7) + 1;
            return [
              newMonth && (
                <span
                  key={`m${d}`}
                  className="w-0 overflow-visible text-xs whitespace-nowrap text-muted-foreground"
                  style={{ gridColumn: d === first ? 1 : col + (weekdayOf(d) ? 1 : 0), gridRow: 1 }}
                >
                  {new Date(d * 864e5).toLocaleDateString(lang, {
                    month: "short",
                    timeZone: "UTC",
                  })}
                </span>
              ),
              <span
                key={d}
                {...tipProps(dayLabel(d, lang), [
                  { color: cat.color, value: fmtDuration(min), label: cat.name },
                ])}
                tabIndex={-1}
                className="aspect-square rounded-[4px] hover:ring-2 hover:ring-foreground"
                style={{
                  gridColumn: col,
                  gridRow: weekdayOf(d) + 2,
                  background: min
                    ? `color-mix(in oklab, ${cat.color} ${25 + 75 * Math.sqrt(min / max)}%, var(--muted))`
                    : "var(--muted)",
                }}
              />,
            ];
          })}
        </div>
      </div>
    </Panel>
  );
}

/* 8 ---------------------------------------------------------------- */

/** A smooth curve that never overshoots its points. */
function smooth(p: [number, number][]) {
  if (p.length < 2) return "";
  const slope = p.slice(1).map(([x, y], i) => (y - p[i][1]) / (x - p[i][0]));
  const m = p.map((_, i) => {
    const [a, b] = [slope[i - 1], slope[i]];
    if (a === undefined) return b;
    if (b === undefined) return a;
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return p.slice(1).reduce((d, [x, y], i) => {
    const [px, py] = p[i];
    const h = (x - px) / 3;
    return `${d}C${px + h},${py + m[i] * h} ${x - h},${y - m[i + 1] * h} ${x},${y}`;
  }, `M${p[0]}`);
}

const MAX_LINES = 4;

export function Trend({ entries, from, to }: ChartProps) {
  const ranked = useRanked(entries);
  const { settings } = useApp();
  const lang = useLang();
  const t = useT();
  const [ref, width] = useWidth();
  const long = to - from >= 28;
  const [weekly, setWeekly] = useState(true);
  const byWeek = weekly && long;
  const [chosen, setChosen] = useState<string[]>([]);
  const [hover, setHover] = useState<number | null>(null);
  const kept = ranked.filter((r) => chosen.includes(r.cat.id));
  const shown = kept.length ? kept : ranked.slice(1, 2).length ? ranked.slice(1, 2) : ranked;

  const step = byWeek ? 7 : 1;
  // Begin with the first full week, as part of a week would look like a dip.
  const start = byWeek ? from + ((7 - weekdayOf(from)) % 7) : from;
  const count = Math.floor((to - start) / step) + 1;
  const series = shown.map(({ cat }) => {
    const days = byDay(entries.filter((x) => x.c === cat.id), settings.dayStart);
    const values = Array<number>(count).fill(0);
    for (const [d, m] of days)
      if (d >= start) values[Math.floor((d - start) / step)] += m / 60;
    return { cat, values };
  });

  const peak = Math.max(1, ...series.flatMap((s) => s.values));
  const tick = [0.5, 1, 2, 3, 5, 10, 15, 20, 25, 50].find((n) => peak / n <= 4) ?? 50;
  const top = Math.ceil(peak / tick) * tick;
  const [H, L, R, T, B] = [230, 34, 10, 10, 26];
  const x = (i: number) => L + (count > 1 ? (i / (count - 1)) * (width - L - R) : (width - L - R) / 2);
  const y = (v: number) => T + (1 - v / top) * (H - T - B);
  const labelEvery = Math.ceil(count / Math.max(2, Math.floor(width / 75)));
  const name = (i: number) =>
    byWeek
      ? t("Week of {d}", { d: fmtDay(start + i * 7) })
      : dayLabel(start + i, lang);

  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const at = (e.clientX - box.x - L) / (width - L - R);
    const i = Math.min(count - 1, Math.max(0, Math.round(at * (count - 1))));
    setHover(i);
    setTip({
      x: e.clientX,
      y: e.clientY,
      title: name(i),
      rows: series.map((s) => ({
        color: s.cat.color,
        value: fmtDuration(s.values[i] * 60),
        label: s.cat.name,
      })),
    });
  };

  return (
    <Panel
      title={t("Over time")}
      aside={
        long && (
          <Segmented
            label={t("Group by")}
            value={weekly ? "w" : "d"}
            onChange={(v) => setWeekly(v === "w")}
            options={[
              { value: "w", label: t("Weekly") },
              { value: "d", label: t("Daily") },
            ]}
          />
        )
      }
    >
      <div className="mb-4 flex flex-wrap gap-1.5">
        {ranked.map(({ cat }) => {
          const on = shown.some((s) => s.cat.id === cat.id);
          return (
            <Chip
              key={cat.id}
              cat={cat}
              active={on}
              onClick={() => {
                const now = shown.map((s) => s.cat.id);
                setChosen(
                  on
                    ? now.filter((id) => id !== cat.id)
                    : [...now, cat.id].slice(-MAX_LINES),
                );
              }}
            />
          );
        })}
      </div>
      <div ref={ref} className="mt-auto">
        {width > 0 && (
          <svg
            width={width}
            height={H}
            role="img"
            aria-label={`${t("Over time")}: ${series.map((s) => s.cat.name).join(", ")}`}
            onPointerMove={onMove}
            onPointerLeave={() => {
              setHover(null);
              setTip(null);
            }}
          >
            {Array.from({ length: Math.round(top / tick) + 1 }, (_, i) => i * tick).map((v) => (
              <g key={v}>
                <line x1={L} x2={width - R} y1={y(v)} y2={y(v)} stroke="var(--border)" />
                <text x={L - 8} y={y(v) + 4} textAnchor="end" className="fill-muted-foreground text-[11px] tabular-nums">
                  {v}h
                </text>
              </g>
            ))}
            {Array.from({ length: count }, (_, i) => i)
              .filter((i) => i % labelEvery === 0)
              .map((i) => (
                <text
                  key={i}
                  x={x(i)}
                  y={H - 6}
                  textAnchor={i === 0 ? "start" : x(i) > width - 30 ? "end" : "middle"}
                  className="fill-muted-foreground text-[11px] tabular-nums"
                >
                  {fmtDay(start + i * step)}
                </text>
              ))}
            {hover !== null && hover < count && (
              <line x1={x(hover)} x2={x(hover)} y1={T} y2={H - B} stroke="var(--muted-foreground)" />
            )}
            {series.map(({ cat, values }) => {
              const pts = values.map((v, i): [number, number] => [x(i), y(v)]);
              const path = smooth(pts);
              return (
                <g key={cat.id}>
                  {path && (
                    <path
                      d={`${path}L${x(count - 1)},${y(0)}L${x(0)},${y(0)}Z`}
                      fill={cat.color}
                      opacity={0.12}
                    />
                  )}
                  <path d={path} fill="none" stroke={cat.color} strokeWidth={2} strokeLinecap="round" />
                  {pts.map(
                    ([cx, cy], i) =>
                      (count <= 32 || i === hover) && (
                        <circle
                          key={i}
                          cx={cx}
                          cy={cy}
                          r={i === hover ? 5.5 : 4}
                          fill={cat.color}
                          stroke="var(--card)"
                          strokeWidth={2}
                        />
                      ),
                  )}
                </g>
              );
            })}
          </svg>
        )}
      </div>
      <p className="mt-2 text-center text-sm text-muted-foreground">
        {t("Pick up to {n} categories to compare them.", { n: MAX_LINES })}
      </p>
    </Panel>
  );
}

/* 9 ---------------------------------------------------------------- */

export function Weekdays({ entries }: ChartProps) {
  const { settings } = useApp();
  const ranked = useRanked(entries);
  const names = useWeekdays();
  const t = useT();
  const counts = Array<number>(7).fill(0);
  for (const d of byDay(entries, settings.dayStart).keys()) counts[weekdayOf(d)]++;
  const perCat = ranked.map(({ cat }) => {
    const week = Array<number>(7).fill(0);
    for (const [d, m] of byDay(entries.filter((x) => x.c === cat.id), settings.dayStart))
      week[weekdayOf(d)] += m / counts[weekdayOf(d)];
    return { cat, week };
  });
  return (
    <Panel title={t("An average week")}>
      <div className="grid gap-2">
        {names.map((name, i) => (
          <div key={name} className="grid grid-cols-[2.5rem_minmax(0,1fr)] items-center">
            <span className="text-sm">{name}</span>
            <div className="flex h-6 gap-0.5 overflow-hidden rounded-md bg-muted">
              {perCat.map(
                ({ cat, week }) =>
                  week[i] > 0 && (
                    <span
                      key={cat.id}
                      {...tipProps(name, [
                        { color: cat.color, value: fmtDuration(week[i]), label: cat.name },
                      ])}
                      className="rounded-[4px] outline-none hover:opacity-80 focus-visible:opacity-70"
                      style={{ width: `${(week[i] / DAY) * 100}%`, background: cat.color }}
                    />
                  ),
              )}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-1 ml-10 flex justify-between text-[11px] text-muted-foreground tabular-nums">
        {[0, 6, 12, 18, 24].map((h) => (
          <span key={h}>{h}h</span>
        ))}
      </div>
      <Legend ranked={ranked} />
    </Panel>
  );
}

const Legend = ({ ranked }: { ranked: Ranked[] }) => (
  <ul className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-4 text-sm">
    {ranked.map(({ cat }) => (
      <li key={cat.id} className="flex min-w-0 items-center gap-1.5">
        <Dot color={cat.color} />
        <span className="truncate">{cat.name}</span>
      </li>
    ))}
  </ul>
);

/* 10 --------------------------------------------------------------- */

export function DayClock({ entries }: ChartProps) {
  const cats = useCategories();
  const t = useT();
  const hours = useMemo(() => {
    const perCat = new Map<string, number[]>();
    for (const id of Object.keys(totals(entries)))
      perCat.set(id, byHour(entries.filter((x) => x.c === id)));
    return Array.from({ length: 24 }, (_, h) => {
      let best = "";
      let most = 0;
      let all = 0;
      for (const [id, list] of perCat) {
        all += list[h];
        if (list[h] > most) [best, most] = [id, list[h]];
      }
      return { best, part: all ? most / all : 0 };
    });
  }, [entries]);
  const point = (r: number, h: number) => {
    const a = (h / 24) * 2 * Math.PI - Math.PI / 2;
    return `${(100 + r * Math.cos(a)).toFixed(2)},${(100 + r * Math.sin(a)).toFixed(2)}`;
  };
  const present = [...new Set(hours.map((h) => h.best))].flatMap((id) => {
    const cat = cats.get(id);
    return cat ? [{ cat, min: 0 }] : [];
  });
  return (
    <Panel title={t("A typical day")}>
      <svg viewBox="0 0 200 200" className="mx-auto w-full max-w-72">
        {hours.map(({ best, part }, h) => {
          const cat = cats.get(best);
          const [a, b] = [h + 0.06, h + 0.94];
          const r = 88;
          return (
            <path
              key={h}
              {...tipProps(
                `${h}:00–${h + 1}:00`,
                cat
                  ? [{ color: cat.color, value: cat.name, label: `${Math.round(part * 100)}%` }]
                  : [{ value: t("Empty") }],
              )}
              d={`M${point(52, a)}L${point(r, a)}A${r},${r} 0 0 1 ${point(r, b)}L${point(52, b)}A52,52 0 0 0 ${point(52, a)}Z`}
              fill={cat?.color ?? "var(--muted)"}
              strokeLinejoin="round"
              className="outline-none hover:opacity-80 focus-visible:opacity-70"
            />
          );
        })}
        {[0, 6, 12, 18].map((h) => {
          const [cx, cy] = point(40, h).split(",");
          return (
            <text
              key={h}
              x={cx}
              y={Number(cy) + 4}
              textAnchor="middle"
              className="fill-muted-foreground text-[11px] font-semibold"
            >
              {h}
            </text>
          );
        })}
      </svg>
      <p className="mt-3 text-center text-sm text-muted-foreground">
        {t("What you do most in each hour")}
      </p>
      <Legend ranked={present} />
    </Panel>
  );
}

/* 11 --------------------------------------------------------------- */

export function Facts({ entries, from, to }: ChartProps) {
  const { settings } = useApp();
  const t = useT();
  const lang = useLang();
  const days = byDay(entries, settings.dayStart);
  let best = 0;
  let run = 0;
  for (let d = from; d <= to; d++) {
    run = days.has(d) ? run + 1 : 0;
    best = Math.max(best, run);
  }
  const longest = entries.reduce((a, b) => (b.e - b.s > a.e - a.s ? b : a));
  const cat = useCategories().get(longest.c);
  const facts = [
    { label: t("Tracked per day"), value: fmtDuration(sum(entries) / days.size) },
    { label: t("Days tracked"), value: `${days.size} / ${to - from + 1}` },
    {
      label: t("Longest streak"),
      value: best === 1 ? t("1 day") : t("{n} days", { n: best }),
    },
    {
      label: t("Longest stretch"),
      value: fmtDuration(longest.e - longest.s),
      note: `${cat?.name}, ${dayLabel(dayOf(longest.s, settings.dayStart), lang)}`,
    },
  ];
  return (
    <Panel>
      <dl className="grid flex-1 grid-cols-2 content-center gap-x-6 gap-y-5 lg:grid-cols-4">
        {facts.map((f) => (
          <div key={f.label} className="min-w-0">
            <dt className="text-sm text-muted-foreground">{f.label}</dt>
            <dd className="text-2xl font-bold">{f.value}</dd>
            {f.note && <dd className="truncate text-sm">{f.note}</dd>}
          </div>
        ))}
      </dl>
    </Panel>
  );
}

/* 12 --------------------------------------------------------------- */

export function Table({ entries, from, to }: ChartProps) {
  const { entries: everything, settings } = useApp();
  const ranked = useRanked(entries);
  const t = useT();
  const all = sum(entries);
  const days = byDay(entries, settings.dayStart).size;
  // The same number of days, just before this range.
  const start = dayStart(from - (to - from + 1), settings.dayStart);
  const before = totals(
    clip(everything, start, dayStart(from, settings.dayStart)),
  );
  // Only compare when tracking had already begun for the whole earlier period.
  const hasBefore = everything.length > 0 && everything[0].s < start + DAY;
  return (
    <Panel title={t("The numbers")}>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-right text-muted-foreground [&_th]:px-3 [&_th]:py-2 [&_th]:font-medium">
              <th className="text-left">{t("Category")}</th>
              <th>{t("Time")}</th>
              <th>{t("Share")}</th>
              <th>{t("Per day")}</th>
              {hasBefore && <th>{t("Vs. period before")}</th>}
            </tr>
          </thead>
          <tbody>
            {ranked.map(({ cat, min }) => {
              const diff = min - (before[cat.id] ?? 0);
              return (
                <tr key={cat.id} className="border-t text-right tabular-nums [&_td]:px-3 [&_td]:py-2">
                  <td className="text-left">
                    <span className="flex items-center gap-2">
                      <Dot color={cat.color} />
                      {cat.name}
                    </span>
                  </td>
                  <td className="font-bold">{fmtDuration(min)}</td>
                  <td>{share(min, all)}</td>
                  <td>{fmtDuration(min / days)}</td>
                  {hasBefore && (
                    <td>
                      {Math.abs(diff) < 1
                        ? "0m"
                        : `${diff > 0 ? "+" : "−"}${fmtDuration(Math.abs(diff))}`}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
