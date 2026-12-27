"use client";

import { cn } from "cn";
import {
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { setTip } from "@/components/bits";
import { useLang, useT, type Lang } from "@/lib/i18n";
import { clip, dominant, totals, type Entry } from "@/lib/entries";
import {
  actions,
  useApp,
  useCategories,
  useLiveEntries,
  useNowMin,
  type Category,
  type Settings,
} from "@/lib/store";
import { DAY, dayOf, dayStart, fmtClock, fmtDay, fmtDuration } from "@/lib/time";

/** What a drag would paint: a category id, or null to erase. */
export type Tool = string | null;
type Cats = Map<string, Category>;

const CELL_MIN = { 60: 26, 30: 20, 15: 14 } as const;

export const dayLabel = (day: number, lang: Lang) =>
  new Date(day * DAY * 60000).toLocaleDateString(lang === "de" ? "de" : "en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });

/** A cell's colour, split in proportion when it holds more than one thing. */
function cellFill(parts: Entry[], s: number, size: number, cats: Cats) {
  if (!parts.length) return undefined;
  const color = (c: string) => cats.get(c)?.color ?? "transparent";
  if (parts.length === 1 && parts[0].e - parts[0].s === size)
    return color(parts[0].c);
  const pct = (m: number) => `${((m - s) / size) * 100}%`;
  const stops = parts.flatMap((p) => [
    `transparent ${pct(p.s)}`,
    `${color(p.c)} ${pct(p.s)}`,
    `${color(p.c)} ${pct(p.e)}`,
    `transparent ${pct(p.e)}`,
  ]);
  return `linear-gradient(90deg, ${stops.join(", ")})`;
}

const Row = memo(function Row({
  day,
  label,
  entries,
  cats,
  look,
  slot,
  startHour,
  preview,
  tool,
  nowSlot,
  tabStop,
  interactive,
}: {
  day: number;
  label: string;
  entries: Entry[];
  cats: Cats;
  look: Settings["look"];
  slot: number;
  startHour: number;
  /** Cells being painted in this row, as a comma-joined list of start minutes. */
  preview: string;
  tool: Tool;
  nowSlot: number | null;
  tabStop: number | null;
  interactive: boolean;
}) {
  const from = dayStart(day, startHour);
  const cols = DAY / slot;
  const painting = new Set(preview ? preview.split(",").map(Number) : []);
  const toolColor = tool ? cats.get(tool)?.color : undefined;

  return (
    <div role="row" className="flex items-stretch">
      <div
        role="rowheader"
        className={cn(
          "sticky left-0 z-10 flex w-14 shrink-0 items-center bg-card text-xs font-semibold tabular-nums",
          nowSlot === null && "text-muted-foreground",
        )}
      >
        {fmtDay(day)}
      </div>
      <div
        className="relative grid flex-1"
        style={{
          gridTemplateColumns: `repeat(${cols}, minmax(${CELL_MIN[slot as 60]}px, 1fr))`,
        }}
      >
        {Array.from({ length: cols }, (_, i) => {
          const s = from + i * slot;
          const parts = clip(entries, s, s + slot);
          const marked = painting.has(s);
          const main = dominant(parts);
          const mainColor = main ? cats.get(main)?.color : undefined;
          let background: string | undefined;
          if (marked) background = toolColor;
          else if (look === "blocks") background = cellFill(parts, s, slot, cats);
          else if (look === "stars") background = mainColor;
          const names = Object.keys(totals(parts))
            .map((c) => cats.get(c)?.name)
            .join(", ");
          const shape =
            look === "blocks"
              ? "inset-[1.5px] rounded-[5px]"
              : look === "stars"
                ? "star top-1/2 left-1/2 aspect-square w-[min(88%,1.5rem)] -translate-x-1/2 -translate-y-1/2"
                : "inset-x-0 inset-y-[27%]";
          const Cell = interactive ? "button" : "div";
          return (
            <Cell
              key={i}
              role="gridcell"
              {...(interactive && {
                type: "button" as const,
                tabIndex: s === tabStop ? 0 : -1,
                "data-s": s,
                "aria-label": `${label} ${fmtClock(s)}–${fmtClock(s + slot)}${names ? `, ${names}` : ""}`,
              })}
              className="group/cell relative h-7 outline-none sm:h-8"
            >
              <span
                className={cn(
                  "absolute group-focus-visible/cell:ring-3 group-focus-visible/cell:ring-ring",
                  shape,
                  !background && "bg-muted",
                  interactive && !background && "group-hover/cell:bg-accent",
                  look === "line" && !marked && "bg-muted",
                )}
                style={{ background }}
              />
              {s === nowSlot && (
                <span className="absolute inset-0 rounded-[6px] ring-2 ring-foreground ring-inset" />
              )}
            </Cell>
          );
        })}
        {look === "line" &&
          entries.map((x) => (
            <span
              key={x.s}
              className="pointer-events-none absolute inset-y-[22%] rounded-[5px]"
              style={{
                left: `calc(${((x.s - from) / DAY) * 100}% + 1px)`,
                width: `max(2px, calc(${((x.e - x.s) / DAY) * 100}% - 2px))`,
                background: cats.get(x.c)?.color,
                opacity: preview ? 0.45 : 1,
              }}
            />
          ))}
      </div>
    </div>
  );
});

export function TimeGrid({
  endDay,
  days,
  tool,
  interactive = true,
}: {
  endDay: number;
  days: number;
  tool: Tool;
  interactive?: boolean;
}) {
  const { settings } = useApp();
  const { look, slot, dayStart: startHour } = settings;
  const entries = useLiveEntries();
  const cats = useCategories();
  const t = useT();
  const lang = useLang();
  const now = useNowMin();
  const today = dayOf(now, startHour);
  const nowSlot = Math.floor(now / slot) * slot;

  const rows = useMemo(() => {
    const first = dayStart(endDay - days + 1, startHour);
    const shown = clip(entries, first, first + days * DAY);
    return Array.from({ length: days }, (_, i) => {
      const from = first + i * DAY;
      return { day: endDay - days + 1 + i, entries: clip(shown, from, from + DAY) };
    });
  }, [entries, endDay, days, startHour]);

  const [painted, setPainted] = useState<number[]>([]);
  const drag = useRef<{ cells: Set<number>; x: number; y: number } | null>(null);
  const lastPointer = useRef("mouse");
  const box = useRef<HTMLDivElement>(null);
  const [focused, setFocused] = useState<number | null>(null);
  const lastRowStart = dayStart(endDay, startHour);
  const firstRowStart = lastRowStart - (days - 1) * DAY;
  const tabStop =
    focused !== null &&
    focused >= firstRowStart &&
    focused < lastRowStart + DAY &&
    focused % slot === 0
      ? focused
      : lastRowStart;

  /** Paint one cell, or erase it if it already holds only this category. */
  const toggle = (s: number) => {
    const parts = clip(entries, s, s + slot);
    const same =
      parts.length === 1 && parts[0].c === tool && parts[0].e - parts[0].s === slot;
    actions.paint([{ s, e: s + slot, c: same ? null : tool }]);
  };

  // Follow the pointer even when it leaves the grid mid-drag.
  useEffect(() => {
    if (!interactive) return;
    const cellAt = (x: number, y: number) => {
      const el = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-s]");
      return el && box.current?.contains(el) ? Number(el.dataset.s) : null;
    };
    const move = (e: PointerEvent) => {
      const d = drag.current;
      if (!d) return;
      // A quick move can jump over cells, so check the whole path since last time.
      const [dx, dy] = [e.clientX - d.x, e.clientY - d.y];
      const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 6));
      const before = d.cells.size;
      for (let i = 1; i <= steps; i++) {
        const s = cellAt(d.x + (dx * i) / steps, d.y + (dy * i) / steps);
        if (s !== null) d.cells.add(s);
      }
      [d.x, d.y] = [e.clientX, e.clientY];
      if (d.cells.size !== before) setPainted([...d.cells]);
    };
    const finish = (save: boolean) => {
      const d = drag.current;
      if (!d) return;
      drag.current = null;
      setPainted([]);
      if (!save) return;
      if (d.cells.size === 1) toggle([...d.cells][0]);
      else
        actions.paint([...d.cells].map((s) => ({ s, e: s + slot, c: tool })));
    };
    const up = () => finish(true);
    const cancel = () => finish(false);
    const key = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") cancel();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("keydown", key);
    };
  });

  const showTip = (target: EventTarget, x: number, y: number) => {
    const el = (target as HTMLElement).closest<HTMLElement>("[data-s]");
    if (!el || drag.current) return setTip(null);
    const s = Number(el.dataset.s);
    const sums = totals(clip(entries, s, s + slot));
    setTip({
      x,
      y,
      title: `${dayLabel(dayOf(s, startHour), lang)}, ${fmtClock(s)}–${fmtClock(s + slot)}`,
      rows: Object.keys(sums).length
        ? Object.entries(sums).map(([c, m]) => ({
            color: cats.get(c)?.color,
            value: fmtDuration(m),
            label: cats.get(c)?.name,
          }))
        : [{ value: t("Empty") }],
    });
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const step = {
      ArrowLeft: -slot,
      ArrowRight: slot,
      ArrowUp: -DAY,
      ArrowDown: DAY,
    }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = tabStop + step;
    if (next < firstRowStart || next >= lastRowStart + DAY) return;
    setFocused(next);
    box.current?.querySelector<HTMLElement>(`[data-s="${next}"]`)?.focus();
  };

  return (
    <div className="-mx-1 overflow-x-auto px-1 pb-1">
      <div
        ref={box}
        role="grid"
        aria-label={t("Your hours")}
        className={cn("min-w-max", interactive && "select-none")}
        {...(interactive && {
          onKeyDown,
          onPointerDown: (e) => {
            lastPointer.current = e.pointerType;
            const el = (e.target as HTMLElement).closest<HTMLElement>("[data-s]");
            // On touch, dragging scrolls the grid and a tap paints.
            if (!el || e.button !== 0 || e.pointerType === "touch") return;
            const s = Number(el.dataset.s);
            drag.current = { cells: new Set([s]), x: e.clientX, y: e.clientY };
            setTip(null);
            setPainted([s]);
          },
          onClick: (e) => {
            const el = (e.target as HTMLElement).closest<HTMLElement>("[data-s]");
            // Mouse presses are handled above; this is for touch and keyboard.
            if (!el || (e.detail !== 0 && lastPointer.current !== "touch")) return;
            setFocused(Number(el.dataset.s));
            toggle(Number(el.dataset.s));
          },
          onPointerMove: (e) =>
            e.pointerType !== "touch" && showTip(e.target, e.clientX, e.clientY),
          onPointerLeave: () => setTip(null),
        })}
      >
        <div role="row" className="flex">
          <div
            role="columnheader"
            className="sticky left-0 z-10 flex w-14 shrink-0 items-end bg-card pb-1.5 text-xs text-muted-foreground"
          >
            {t("Date")}
          </div>
          <div
            className="grid flex-1"
            style={{
              gridTemplateColumns: `repeat(24, minmax(${(CELL_MIN[slot] * 60) / slot}px, 1fr))`,
            }}
          >
            {Array.from({ length: 24 }, (_, i) => (
              <div
                key={i}
                role="columnheader"
                className={cn(
                  "pb-1.5 text-xs font-semibold text-muted-foreground tabular-nums",
                  slot === 60 ? "text-center" : "pl-1",
                )}
              >
                {(startHour + i) % 24}
              </div>
            ))}
          </div>
        </div>
        {rows.map((r) => {
          const from = dayStart(r.day, startHour);
          const mine = (s: number) => s >= from && s < from + DAY;
          return (
            <Row
              key={r.day}
              day={r.day}
              label={dayLabel(r.day, lang)}
              entries={r.entries}
              cats={cats}
              look={look}
              slot={slot}
              startHour={startHour}
              preview={painted.filter(mine).join(",")}
              tool={tool}
              nowSlot={interactive && r.day === today ? nowSlot : null}
              tabStop={mine(tabStop) ? tabStop : null}
              interactive={interactive}
            />
          );
        })}
      </div>
    </div>
  );
}
