"use client";

import { Trash2 } from "lucide-react";
import { Panel } from "@/components/bits";
import { Button } from "@/components/ui/button";
import { clip, totals } from "@/lib/entries";
import { useT } from "@/lib/i18n";
import {
  actions,
  useApp,
  useCategories,
  useLiveEntries,
  useNowMin,
  type Goal,
} from "@/lib/store";
import { DAY, dayOf, dayStart, weekdayOf } from "@/lib/time";

export function GoalRing({
  goal,
  removable,
}: {
  goal: Goal;
  removable?: boolean;
}) {
  const { settings } = useApp();
  const cat = useCategories().get(goal.c);
  const entries = useLiveEntries();
  const t = useT();
  const today = dayOf(useNowMin(), settings.dayStart);
  const first = goal.period === "day" ? today : today - weekdayOf(today);
  const from = dayStart(first, settings.dayStart);
  const span = goal.period === "day" ? DAY : 7 * DAY;
  const done = (totals(clip(entries, from, from + span))[goal.c] ?? 0) / 60;
  const pct = Math.min(100, Math.floor((done / goal.hours) * 100 + 1e-6));
  if (!cat) return null;

  return (
    <Panel>
      <div className="flex items-center gap-5">
        <svg viewBox="0 0 100 100" className="size-28 shrink-0" role="img" aria-label={`${cat.name}: ${pct}%`}>
          <circle cx="50" cy="50" r="42" fill="none" stroke="var(--muted)" strokeWidth="13" />
          {pct > 0 && (
            <circle
              cx="50"
              cy="50"
              r="42"
              fill="none"
              stroke={cat.color}
              strokeWidth="13"
              strokeLinecap="round"
              pathLength={100}
              strokeDasharray={`${pct} 100`}
              transform="rotate(-90 50 50)"
              className="transition-[stroke-dasharray] duration-500"
            />
          )}
          <text
            x="50"
            y="51"
            textAnchor="middle"
            dominantBaseline="middle"
            className="fill-foreground text-[20px] font-bold"
          >
            {pct}%
          </text>
        </svg>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{cat.name}</p>
          <p className="text-2xl font-bold">
            {Math.round(done * 10) / 10} / {goal.hours}h
          </p>
          <p className="text-sm text-muted-foreground">
            {goal.period === "day" ? t("today") : t("this week")}
          </p>
        </div>
        {removable && (
          <Button
            variant="ghost"
            size="icon"
            className="self-start"
            aria-label={t("Delete goal: {x}", { x: cat.name })}
            onClick={() => actions.deleteGoal(goal.id)}
          >
            <Trash2 aria-hidden />
          </Button>
        )}
      </div>
    </Panel>
  );
}
