"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { PageTitle, Panel, Segmented } from "@/components/bits";
import {
  Bars,
  DayClock,
  Donut,
  Facts,
  HourHistogram,
  LiveSeconds,
  Stars,
  Table,
  Trend,
  Versus,
  Weekdays,
  YearHeatmap,
} from "@/components/charts";
import { Button } from "@/components/ui/button";
import { clip } from "@/lib/entries";
import { useT } from "@/lib/i18n";
import { actions, useApp, useLiveEntries, useNowMin } from "@/lib/store";
import { dayOf, dayStart } from "@/lib/time";

export default function InsightsPage() {
  const { settings } = useApp();
  const all = useLiveEntries();
  const t = useT();
  const today = dayOf(useNowMin(), settings.dayStart);
  const [range, setRange] = useState(30);

  // "All" runs from the first tracked day.
  const from = range
    ? today - range + 1
    : all.length
      ? Math.min(today, dayOf(all[0].s, settings.dayStart))
      : today;
  const entries = useMemo(
    () =>
      clip(
        all,
        dayStart(from, settings.dayStart),
        dayStart(today + 1, settings.dayStart),
      ),
    [all, from, today, settings.dayStart],
  );
  const props = { entries, from, to: today };

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageTitle>{t("see it 12 different ways")}</PageTitle>
        <Segmented
          label={t("Date range")}
          value={range}
          onChange={setRange}
          className="bg-card text-card-foreground shadow-md [&_button]:aria-pressed:bg-muted"
          options={[
            ...[7, 30, 90, 365].map((n) => ({
              value: n,
              label: t("{n} days", { n }),
            })),
            { value: 0, label: t("All") },
          ]}
        />
      </div>

      {entries.length === 0 ? (
        <Panel className="items-center gap-4 py-16 text-center">
          <p className="max-w-md text-lg">
            {all.length
              ? t("Nothing tracked in this range. Try a longer one.")
              : t("Your charts appear here once you’ve coloured in some hours.")}
          </p>
          {!all.length && (
            <div className="flex flex-wrap justify-center gap-2">
              <Button className="h-9 px-4" nativeButton={false} render={<Link href="/" />}>
                {t("Start tracking")}
              </Button>
              <Button variant="outline" className="h-9 px-4" onClick={actions.showSample}>
                {t("See it with sample data")}
              </Button>
            </div>
          )}
        </Panel>
      ) : (
        <>
          <div className="grid gap-5 lg:grid-cols-[minmax(0,auto)_minmax(0,1fr)]">
            <LiveSeconds />
            <Facts {...props} />
          </div>
          <div className="grid gap-5 lg:grid-cols-3">
            <Bars {...props} />
            <Donut {...props} />
            <Stars {...props} />
          </div>
          <div className="grid gap-5 lg:grid-cols-2">
            <HourHistogram {...props} />
            <Trend {...props} />
          </div>
          <div className="grid gap-5 lg:grid-cols-3">
            <DayClock {...props} />
            <Weekdays {...props} />
            <Versus {...props} />
          </div>
          <YearHeatmap all={all} to={today} />
          <Table {...props} />
        </>
      )}
    </div>
  );
}
