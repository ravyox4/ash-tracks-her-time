"use client";

import {
  ChevronLeft,
  ChevronRight,
  Eraser,
  Play,
  Square,
  Undo2,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  CategorySelect,
  Chip,
  Dot,
  Panel,
  Segmented,
  tipProps,
} from "@/components/bits";
import { GoalRing } from "@/components/goal-ring";
import { LogDialog } from "@/components/log-dialog";
import { useElapsed, useTimerControls } from "@/components/shell";
import { dayLabel, TimeGrid, type Tool } from "@/components/time-grid";
import { Button } from "@/components/ui/button";
import { clip, sum, totals } from "@/lib/entries";
import { useLang, useT } from "@/lib/i18n";
import {
  actions,
  useApp,
  useCategories,
  useLiveEntries,
  useNowMin,
} from "@/lib/store";
import { DAY, dayOf, dayStart, fmtDuration } from "@/lib/time";

export default function TrackPage() {
  const { categories, settings, entries, goals } = useApp();
  const t = useT();
  const lang = useLang();
  const today = dayOf(useNowMin(), settings.dayStart);
  const [picked, setPicked] = useState<Tool>(categories[0]?.id ?? null);
  const [days, setDays] = useState(7);
  const [endDay, setEndDay] = useState<number | null>(null);
  // The picked category may have been deleted or swapped for sample data.
  const tool =
    picked && categories.some((c) => c.id === picked) ? picked : null;
  const end = endDay ?? today;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest("input, textarea, [role=dialog], [role=listbox]")) return;
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "z") {
        e.preventDefault();
        actions.undo();
      } else if (e.ctrlKey || e.metaKey || e.altKey) return;
      else if (e.key.toLowerCase() === "e") setPicked(null);
      else if (/^\d$/.test(e.key)) {
        const c = categories[(Number(e.key) + 9) % 10];
        if (c) setPicked(c.id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [categories]);

  const shift = (dir: number) => {
    const next = Math.min(today, end + dir * days);
    setEndDay(next === today ? null : next);
  };

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-doodle text-6xl leading-[0.85] text-plum uppercase sm:text-8xl">
          {t("Track your time")}
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            label={t("Days shown")}
            value={days}
            onChange={setDays}
            className="bg-card text-card-foreground shadow-md [&_button]:aria-pressed:bg-muted"
            options={[7, 14, 30].map((n) => ({
              value: n,
              label: t("{n} days", { n }),
            }))}
          />
          <div className="flex items-center rounded-xl bg-card p-1 text-card-foreground shadow-md">
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("Earlier")}
              onClick={() => shift(-1)}
            >
              <ChevronLeft aria-hidden />
            </Button>
            <span className="min-w-40 px-1 text-center text-sm font-semibold">
              {dayLabel(end - days + 1, lang)} – {dayLabel(end, lang)}
            </span>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("Later")}
              disabled={end >= today}
              onClick={() => shift(1)}
            >
              <ChevronRight aria-hidden />
            </Button>
          </div>
        </div>
      </div>

      <Panel>
        <div className="mb-4 flex flex-wrap gap-2">
          {categories.map((c, i) => (
            <Chip
              key={c.id}
              cat={c}
              active={tool === c.id}
              hint={i < 10 ? String((i + 1) % 10) : undefined}
              onClick={() => setPicked(c.id)}
            />
          ))}
          <Button
            variant={tool === null ? "default" : "outline"}
            className="h-9 rounded-full px-3.5 font-semibold"
            aria-pressed={tool === null}
            onClick={() => setPicked(null)}
          >
            <Eraser aria-hidden /> {t("Erase")}
          </Button>
        </div>
        <TimeGrid endDay={end} days={days} tool={tool} />
        {!entries.length && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-muted px-4 py-3">
            <p className="max-w-prose">
              {t("Pick a category above, then click or drag across the hours to colour them in.")}
            </p>
            <Button variant="outline" onClick={actions.showSample}>
              {t("See it with sample data")}
            </Button>
          </div>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <LogDialog category={tool ?? ""} />
          <Button variant="ghost" className="h-9" onClick={actions.undo}>
            <Undo2 aria-hidden /> {t("Undo")}
          </Button>
          <div className="flex flex-wrap gap-2 sm:ml-auto">
            <Segmented
              label={t("Cell size")}
              value={settings.slot}
              onChange={(slot) => actions.setSettings({ slot })}
              options={[
                { value: 60, label: t("Hourly") },
                { value: 30, label: "30 min" },
                { value: 15, label: "15 min" },
              ]}
            />
            <Segmented
              label={t("Look")}
              value={settings.look}
              onChange={(look) => actions.setSettings({ look })}
              options={[
                { value: "blocks", label: t("Blocks") },
                { value: "stars", label: t("Stars") },
                { value: "line", label: t("Line") },
              ]}
            />
          </div>
        </div>
      </Panel>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <TimerCard fallback={tool ?? categories[0]?.id ?? ""} />
        <TodayCard today={today} />
      </div>
      {goals.length > 0 && (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {goals.map((g) => (
            <GoalRing key={g.id} goal={g} />
          ))}
        </div>
      )}
    </div>
  );
}

function TimerCard({ fallback }: { fallback: string }) {
  const { timer, categories } = useApp();
  const cats = useCategories();
  const elapsed = useElapsed();
  const controls = useTimerControls();
  const t = useT();
  const [choice, setChoice] = useState<string | null>(null);
  const selected = choice && cats.has(choice) ? choice : fallback;
  const running = timer && cats.get(timer.c);

  return (
    <Panel title={t("Live timer")}>
      <div id="timer" className="scroll-mt-8">
        <p
          className="text-6xl font-bold tabular-nums"
          style={{ opacity: running ? 1 : 0.35 }}
        >
          {elapsed ?? "00:00:00"}
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {running ? (
            <>
              <span className="mr-auto flex min-w-0 items-center gap-2">
                <Dot color={running.color} />
                <span className="truncate">{running.name}</span>
              </span>
              <Button variant="ghost" className="h-9" onClick={actions.discardTimer}>
                {t("Discard")}
              </Button>
              <Button className="h-9 px-4" onClick={controls.stop}>
                <Square className="fill-current" aria-hidden /> {t("Stop and save")}
              </Button>
            </>
          ) : (
            <>
              <CategorySelect
                label={t("Category")}
                value={selected}
                onChange={setChoice}
                className="min-w-48 flex-1"
              />
              <Button
                className="h-9 px-4"
                disabled={!categories.length}
                onClick={() => controls.start(selected)}
              >
                <Play className="fill-current" aria-hidden /> {t("Start")}
              </Button>
            </>
          )}
        </div>
      </div>
    </Panel>
  );
}

function TodayCard({ today }: { today: number }) {
  const { settings } = useApp();
  const cats = useCategories();
  const t = useT();
  const from = dayStart(today, settings.dayStart);
  const entries = clip(useLiveEntries(), from, from + DAY);
  const sums = Object.entries(totals(entries)).sort((a, b) => b[1] - a[1]);
  const tracked = sum(entries);

  return (
    <Panel
      title={t("Today")}
      aside={
        <Link
          href="/insights"
          className="rounded-md text-sm font-semibold underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring"
        >
          {t("See insights")}
        </Link>
      }
    >
      <p className="mb-3">
        <span className="text-3xl font-bold">{fmtDuration(tracked)}</span>{" "}
        <span className="text-muted-foreground">{t("of 24h tracked")}</span>
      </p>
      <div className="flex h-7 gap-0.5 overflow-hidden rounded-lg bg-muted">
        {sums.map(([c, m]) => (
          <span
            key={c}
            {...tipProps(cats.get(c)?.name ?? "", [
              { color: cats.get(c)?.color, value: fmtDuration(m) },
            ])}
            className="rounded-[4px] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
            style={{ width: `${(m / DAY) * 100}%`, background: cats.get(c)?.color }}
          />
        ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {sums.map(([c, m]) => (
          <li key={c} className="flex items-center gap-2">
            <Dot color={cats.get(c)?.color ?? ""} />
            {cats.get(c)?.name}
            <span className="font-bold tabular-nums">{fmtDuration(m)}</span>
          </li>
        ))}
        {!sums.length && (
          <li className="text-muted-foreground">{t("Nothing tracked yet today.")}</li>
        )}
      </ul>
    </Panel>
  );
}
