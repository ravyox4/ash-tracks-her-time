"use client";

import { cn } from "cn";
import { Plus, Trash2, WandSparkles } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { CategorySelect, Dot, PageTitle, Panel, Segmented } from "@/components/bits";
import { GoalRing } from "@/components/goal-ring";
import { Field } from "@/components/log-dialog";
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
import type { Routine } from "@/lib/entries";
import { useLang, useT } from "@/lib/i18n";
import { actions, useApp, useCategories } from "@/lib/store";
import { DAY, fmtClock, fmtDuration, nowMin, parseClock } from "@/lib/time";

export default function PlanPage() {
  const { goals, routines, categories } = useApp();
  const t = useT();

  const fill = () => {
    const now = nowMin();
    const added = actions.fillFromRoutines(now - 7 * DAY, now);
    if (added)
      toast.success(t("Filled {x} from your routines", { x: fmtDuration(added) }), {
        action: { label: t("Undo"), onClick: actions.undo },
      });
    else toast(t("No empty time matched your routines."));
  };

  return (
    <div className="grid gap-10">
      <PageTitle>{t("track goals & routines")}</PageTitle>

      <section>
        <SectionHead tag={t("Goals")} tilt="-rotate-2">
          <FormDialog
            title={t("Add goal")}
            hint={t("How much time do you want to spend on something?")}
            disabled={!categories.length}
          >
            {(done) => <GoalForm onDone={done} />}
          </FormDialog>
        </SectionHead>
        {goals.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {goals.map((g) => (
              <GoalRing key={g.id} goal={g} removable />
            ))}
          </div>
        ) : (
          <Panel>
            <p className="text-muted-foreground">
              {t("No goals yet. Try something like 8 hours of sleep a day, or 2 hours of hobbies a week.")}
            </p>
          </Panel>
        )}
      </section>

      <section>
        <SectionHead tag={t("Routines")} tilt="rotate-1">
          <FormDialog
            title={t("Add routine")}
            hint={t("Routines colour themselves in as their time passes. They never replace anything you tracked yourself.")}
            disabled={!categories.length}
          >
            {(done) => <RoutineForm onDone={done} />}
          </FormDialog>
          {routines.length > 0 && (
            <Button
              className="h-10 bg-card px-4 text-card-foreground shadow-md hover:bg-muted"
              onClick={fill}
            >
              <WandSparkles aria-hidden /> {t("Fill gaps in the last 7 days")}
            </Button>
          )}
        </SectionHead>
        {routines.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {routines.map((r) => (
              <RoutineCard key={r.id} routine={r} />
            ))}
          </div>
        ) : (
          <Panel>
            <p className="text-muted-foreground">
              {t("No routines yet. Add things you do at the same time each day, like sleep, and they’ll be logged for you.")}
            </p>
          </Panel>
        )}
      </section>
    </div>
  );
}

function SectionHead({
  tag,
  tilt,
  children,
}: {
  tag: string;
  tilt: string;
  children: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-center gap-3">
      <h2
        className={cn(
          "mr-2 rounded-2xl bg-card px-6 py-3 text-2xl font-extrabold text-card-foreground shadow-lg",
          tilt,
        )}
      >
        {tag}
      </h2>
      {children}
    </div>
  );
}

function FormDialog({
  title,
  hint,
  disabled,
  children,
}: {
  title: string;
  hint: string;
  disabled?: boolean;
  children: (done: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        disabled={disabled}
        render={
          <Button className="h-10 bg-plum px-4 text-white shadow-md hover:bg-plum/85" />
        }
      >
        <Plus aria-hidden /> {title}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{hint}</DialogDescription>
        </DialogHeader>
        {children(() => setOpen(false))}
      </DialogContent>
    </Dialog>
  );
}

function GoalForm({ onDone }: { onDone: () => void }) {
  const { categories } = useApp();
  const t = useT();
  const [c, setC] = useState(categories[0].id);
  const [hours, setHours] = useState("2");
  const [period, setPeriod] = useState<"day" | "week">("day");
  const max = period === "day" ? 24 : 168;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const n = Number(hours);
    if (!(n > 0 && n <= max)) return;
    actions.addGoal({ c, hours: n, period });
    onDone();
  };
  return (
    <form onSubmit={submit} className="grid gap-4">
      <Field label={t("Category")}>
        <CategorySelect label={t("Category")} value={c} onChange={setC} className="w-full" />
      </Field>
      <div className="flex items-end gap-3">
        <Field label={t("Hours")} id="goal-hours">
          <Input
            id="goal-hours"
            type="number"
            required
            min={0.25}
            max={max}
            step={0.25}
            value={hours}
            onChange={(e) => setHours(e.target.value)}
            className="h-10 w-24"
          />
        </Field>
        <Segmented
          label={t("How often")}
          value={period}
          onChange={setPeriod}
          options={[
            { value: "day", label: t("Every day") },
            { value: "week", label: t("Every week") },
          ]}
        />
      </div>
      <Button type="submit" className="h-9">
        {t("Add goal")}
      </Button>
    </form>
  );
}

/** Monday-first short day names. */
function useDayNames() {
  const lang = useLang();
  return Array.from({ length: 7 }, (_, i) =>
    new Date((i + 4) * 864e5).toLocaleDateString(lang, {
      weekday: "short",
      timeZone: "UTC",
    }),
  );
}

function RoutineForm({ onDone }: { onDone: () => void }) {
  const { categories } = useApp();
  const t = useT();
  const names = useDayNames();
  const [c, setC] = useState(categories[0].id);
  const [start, setStart] = useState("23:00");
  const [end, setEnd] = useState("07:00");
  const [days, setDays] = useState([0, 1, 2, 3, 4, 5, 6]);
  const s = parseClock(start);
  const e = parseClock(end);
  const valid = s !== null && e !== null && s !== e && days.length > 0;
  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    if (!valid) return;
    actions.addRoutine({ c, start: s, end: e, days });
    onDone();
  };
  return (
    <form onSubmit={submit} className="grid gap-4">
      <Field label={t("Category")}>
        <CategorySelect label={t("Category")} value={c} onChange={setC} className="w-full" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t("Start")} id="r-start">
          <Input id="r-start" type="time" required value={start} onChange={(ev) => setStart(ev.target.value)} />
        </Field>
        <Field label={t("End")} id="r-end">
          <Input id="r-end" type="time" required value={end} onChange={(ev) => setEnd(ev.target.value)} />
        </Field>
      </div>
      <fieldset>
        <legend className="mb-1.5 font-medium">{t("Starts on")}</legend>
        <div className="grid grid-cols-7 gap-1">
          {names.map((name, i) => {
            const on = days.includes(i);
            return (
              <Button
                key={name}
                type="button"
                variant={on ? "default" : "secondary"}
                aria-pressed={on}
                className="h-9 px-0"
                onClick={() =>
                  setDays(on ? days.filter((d) => d !== i) : [...days, i].sort())
                }
              >
                {name}
              </Button>
            );
          })}
        </div>
      </fieldset>
      <Button type="submit" className="h-9" disabled={!valid}>
        {t("Add routine")}
      </Button>
    </form>
  );
}

function RoutineCard({ routine: r }: { routine: Routine }) {
  const cat = useCategories().get(r.c);
  const names = useDayNames();
  const t = useT();
  if (!cat) return null;
  const key = [...r.days].sort().join("");
  const when =
    key === "0123456"
      ? t("Every day")
      : key === "01234"
        ? t("Weekdays")
        : key === "56"
          ? t("Weekends")
          : [...r.days].sort().map((d) => names[d]).join(", ");
  return (
    <Panel>
      <div className="flex items-start gap-3">
        <span className="pt-2">
          <Dot color={cat.color} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-bold">{cat.name}</p>
          <p className="tabular-nums">
            {fmtClock(r.start)} – {fmtClock(r.end)}
          </p>
          <p className="text-sm text-muted-foreground">{when}</p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("Delete routine: {x}", { x: cat.name })}
          onClick={() => actions.deleteRoutine(r.id)}
        >
          <Trash2 aria-hidden />
        </Button>
      </div>
    </Panel>
  );
}
