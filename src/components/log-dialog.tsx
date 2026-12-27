"use client";

import { Plus } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { CategorySelect } from "@/components/bits";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useT } from "@/lib/i18n";
import { actions, useApp } from "@/lib/store";
import {
  DAY,
  fmtClock,
  fmtDuration,
  isoDay,
  nowMin,
  parseClock,
  parseIsoDay,
} from "@/lib/time";

export function Field({
  label,
  id,
  children,
}: {
  label: string;
  id?: string;
  children: ReactNode;
}) {
  return (
    <div className="grid min-w-0 gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}

/** Log an exact stretch of time, to the minute. */
export function LogDialog({ category }: { category: string }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="secondary" className="h-9" />}>
        <Plus aria-hidden /> {t("Log exact times")}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("Log exact times")}</DialogTitle>
          <DialogDescription>
            {t("Down to the minute. This replaces anything already tracked in that time.")}
          </DialogDescription>
        </DialogHeader>
        <LogForm category={category} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function LogForm({
  category,
  onDone,
}: {
  category: string;
  onDone: () => void;
}) {
  const t = useT();
  const { categories } = useApp();
  const [now] = useState(nowMin);
  const [cat, setCat] = useState(category || categories[0]?.id);
  const [date, setDate] = useState(isoDay(Math.floor((now - 60) / DAY)));
  const [start, setStart] = useState(fmtClock(now - 60));
  const [end, setEnd] = useState(fmtClock(now));

  const day = parseIsoDay(date);
  const s = parseClock(start);
  const e = parseClock(end);
  const length = s === null || e === null ? 0 : e > s ? e - s : e - s + DAY;
  const valid = day !== null && length > 0 && s !== null;
  const future = valid && day * DAY + s > now;

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    if (!valid || future) return;
    const from = day * DAY + s;
    actions.paint([{ s: from, e: from + length, c: cat }]);
    toast.success(t("Saved {x}", { x: fmtDuration(length) }));
    onDone();
  };

  return (
    <form onSubmit={submit} className="grid gap-4">
      <Field label={t("Category")}>
        <CategorySelect
          label={t("Category")}
          value={cat}
          onChange={setCat}
          className="w-full"
        />
      </Field>
      <Field label={t("Date")} id="log-date">
        <Input
          id="log-date"
          type="date"
          required
          max={isoDay(Math.floor(now / DAY))}
          value={date}
          onChange={(ev) => setDate(ev.target.value)}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t("Start")} id="log-start">
          <Input
            id="log-start"
            type="time"
            required
            value={start}
            onChange={(ev) => setStart(ev.target.value)}
          />
        </Field>
        <Field label={t("End")} id="log-end">
          <Input
            id="log-end"
            type="time"
            required
            value={end}
            onChange={(ev) => setEnd(ev.target.value)}
          />
        </Field>
      </div>
      <p role="status" className="text-sm text-muted-foreground">
        {future
          ? t("That start time is still in the future.")
          : valid &&
            fmtDuration(length) +
              (e! <= s! ? ` · ${t("ends the next day")}` : "")}
      </p>
      <Button type="submit" className="h-9" disabled={!valid || future}>
        {t("Save")}
      </Button>
    </form>
  );
}
