"use client";

import { Download, Plus, Trash2, Upload } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { PageTitle, Panel, Segmented } from "@/components/bits";
import { Donut } from "@/components/charts";
import { dayLabel, TimeGrid } from "@/components/time-grid";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { clip, totals } from "@/lib/entries";
import { useLang, useT } from "@/lib/i18n";
import {
  download,
  fileName,
  readFile,
  toCsv,
  toHtml,
  type Row,
} from "@/lib/io";
import {
  actions,
  PALETTE,
  sanitise,
  uid,
  useApp,
  useIsSample,
  useNowMin,
  type Category,
  type State,
} from "@/lib/store";
import { dayOf, dayStart, fmtDuration, fmtHours, isoDay } from "@/lib/time";

export default function SettingsPage() {
  const { settings } = useApp();
  const t = useT();
  const set = actions.setSettings;
  const presets = [0, 4, 6, 8];

  return (
    <div className="grid gap-6">
      <PageTitle>{t("customize it")}</PageTitle>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Panel title={t("Look and feel")}>
          <div className="grid gap-5">
            <Setting label={t("Theme")}>
              <Segmented
                label={t("Theme")}
                value={settings.theme}
                onChange={(theme) => set({ theme })}
                options={[
                  { value: "light", label: t("Light") },
                  { value: "dark", label: t("Dark") },
                ]}
              />
            </Setting>
            <Setting label={t("Grid style")}>
              <Segmented
                label={t("Grid style")}
                value={settings.look}
                onChange={(look) => set({ look })}
                options={[
                  { value: "blocks", label: t("Blocks") },
                  { value: "stars", label: t("Stars") },
                  { value: "line", label: t("Line") },
                ]}
              />
            </Setting>
            <Setting label={t("How you track")}>
              <Segmented
                label={t("How you track")}
                value={settings.slot}
                onChange={(slot) => set({ slot })}
                options={[
                  { value: 60, label: t("Hourly") },
                  { value: 30, label: "30 min" },
                  { value: 15, label: "15 min" },
                ]}
              />
            </Setting>
            <Setting label={t("Day start time")}>
              <Segmented
                label={t("Day start time")}
                value={settings.dayStart}
                onChange={(dayStart) => set({ dayStart })}
                options={presets.map((h) => ({ value: h, label: `${h}:00` }))}
              />
              <label className="flex items-center gap-2 text-sm">
                {t("Custom")}
                <Input
                  type="number"
                  min={0}
                  max={23}
                  value={settings.dayStart}
                  onChange={(e) => {
                    const h = Number(e.target.value);
                    if (e.target.value && Number.isInteger(h) && h >= 0 && h < 24)
                      set({ dayStart: h });
                  }}
                  className="w-16"
                />
              </label>
            </Setting>
            <Setting label={t("Language")}>
              <Segmented
                label={t("Language")}
                value={settings.lang}
                onChange={(lang) => set({ lang })}
                options={[
                  { value: "en", label: "English" },
                  { value: "de", label: "Deutsch" },
                ]}
              />
            </Setting>
          </div>
        </Panel>
        <Categories />
        <ImportCard />
        <ExportCard />
      </div>
      <ClearCard />
    </div>
  );
}

const Setting = ({ label, children }: { label: string; children: ReactNode }) => (
  <div>
    <p className="mb-1.5 text-sm text-muted-foreground">{label}</p>
    <div className="flex flex-wrap items-center gap-3">{children}</div>
  </div>
);

/* ---------- categories ---------- */

function Categories() {
  const { categories, entries } = useApp();
  const t = useT();
  const [removing, setRemoving] = useState<Category | null>(null);
  const sums = totals(entries);

  const add = () => {
    const used = new Set(categories.map((c) => c.color));
    actions.saveCategory({
      id: uid(),
      name: t("New category"),
      color:
        PALETTE.find((c) => !used.has(c)) ??
        PALETTE[categories.length % PALETTE.length],
    });
  };
  const remove = (c: Category) => {
    actions.deleteCategory(c.id);
    setRemoving(null);
    toast(t("Deleted {x}", { x: c.name }), {
      action: { label: t("Undo"), onClick: actions.undo },
    });
  };

  return (
    <Panel
      title={t("Categories")}
      aside={
        <Button variant="secondary" onClick={add}>
          <Plus aria-hidden /> {t("Add category")}
        </Button>
      }
    >
      <ul className="grid gap-2">
        {categories.map((c) => (
          <li key={c.id} className="flex items-center gap-2">
            <CategoryFields key={`${c.name}${c.color}`} cat={c} />
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("Delete {x}", { x: c.name })}
              onClick={() => (sums[c.id] ? setRemoving(c) : remove(c))}
            >
              <Trash2 aria-hidden />
            </Button>
          </li>
        ))}
      </ul>
      <Confirm
        open={!!removing}
        onClose={() => setRemoving(null)}
        title={t("Delete {x}?", { x: removing?.name ?? "" })}
        text={t("This also removes the {x} tracked in it, and its goals and routines.", {
          x: fmtHours(sums[removing?.id ?? ""] ?? 0),
        })}
        action={t("Delete category")}
        onConfirm={() => removing && remove(removing)}
      />
    </Panel>
  );
}

/** Edits are saved on blur, so each one is a single undo step. */
function CategoryFields({ cat }: { cat: Category }) {
  const t = useT();
  const [name, setName] = useState(cat.name);
  const [color, setColor] = useState(cat.color);
  const save = () => {
    const next = name.trim().slice(0, 60) || cat.name;
    if (next !== cat.name || color !== cat.color)
      actions.saveCategory({ ...cat, name: next, color });
    else setName(next);
  };
  return (
    <>
      <input
        type="color"
        aria-label={t("Color for {x}", { x: cat.name })}
        value={color}
        onChange={(e) => setColor(e.target.value)}
        onBlur={save}
        className="size-9 shrink-0 cursor-pointer appearance-none overflow-hidden rounded-xl border-0 bg-transparent outline-none focus-visible:ring-3 focus-visible:ring-ring [&::-webkit-color-swatch]:rounded-xl [&::-webkit-color-swatch]:border-0 [&::-webkit-color-swatch-wrapper]:p-0"
      />
      <Input
        aria-label={t("Category name")}
        value={name}
        maxLength={60}
        onChange={(e) => setName(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        className="h-9"
      />
    </>
  );
}

/* ---------- import ---------- */

type Pending =
  | { kind: "rows"; rows: Row[]; skipped: number }
  | { kind: "backup"; state: State };

function ImportCard() {
  const t = useT();
  const isSample = useIsSample();
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Pending | null>(null);

  const choose = async (files: FileList | null) => {
    if (!files?.length) return;
    try {
      const results = await Promise.all([...files].map(readFile));
      const backup = results.find((r) => r?.kind === "backup");
      if (backup?.kind === "backup") {
        const state = sanitise(backup.data);
        if (!state) throw new Error();
        setPending({ kind: "backup", state });
      } else {
        const found = results.flatMap((r) => (r?.kind === "rows" ? [r] : []));
        if (!found.length) throw new Error();
        setPending({
          kind: "rows",
          rows: found.flatMap((f) => f.rows),
          skipped:
            found.reduce((n, f) => n + f.skipped, 0) +
            (results.length - found.length),
        });
      }
    } catch {
      toast.error(
        t("Couldn’t find any tracked time in that file. It needs Date, Start, End and Category columns, or a grid with dates down the side and hours across the top."),
        { duration: 9000 },
      );
    } finally {
      if (input.current) input.current.value = "";
    }
  };

  const apply = () => {
    if (!pending) return;
    // Imports always go into the real data, never the sample.
    if (isSample) actions.hideSample();
    if (pending.kind === "rows") actions.importRows(pending.rows);
    else actions.restore(pending.state);
    setPending(null);
    toast.success(t("Import finished"), {
      action: { label: t("Undo"), onClick: actions.undo },
    });
  };

  return (
    <Panel title={t("Import data")}>
      <input
        ref={input}
        type="file"
        multiple
        hidden
        accept=".csv,.txt,.html,.htm,.xlsx,.json"
        aria-label={t("Import data")}
        onChange={(e) => choose(e.target.files)}
      />
      <Button
        variant="secondary"
        className="h-12 w-full text-base"
        onClick={() => input.current?.click()}
      >
        <Upload aria-hidden /> {t("Choose CSV, HTML, Excel or JSON files")}
      </Button>
      <p className="mt-3 text-sm text-muted-foreground">
        {t("You’ll see what was found before anything changes. A JSON backup from this app replaces everything, other files are added to what you have.")}
      </p>
      <Confirm
        open={!!pending}
        onClose={() => setPending(null)}
        title={
          pending?.kind === "backup" ? t("Restore this backup?") : t("Add this data?")
        }
        text={
          pending?.kind === "backup"
            ? t("It holds {x} of tracked time and replaces everything you have now.", {
                x: fmtHours(pending.state.entries.reduce((n, x) => n + x.e - x.s, 0)),
              })
            : pending
              ? [
                  t("Found {x} in {n} entries. Where times overlap, the imported ones win.", {
                    x: fmtDuration(pending.rows.reduce((n, r) => n + r.e - r.s, 0)),
                    n: pending.rows.length,
                  }),
                  pending.skipped &&
                    t("{n} rows or files couldn’t be read and will be skipped.", {
                      n: pending.skipped,
                    }),
                ]
                  .filter(Boolean)
                  .join(" ")
              : ""
        }
        action={pending?.kind === "backup" ? t("Restore backup") : t("Add data")}
        onConfirm={apply}
      />
    </Panel>
  );
}

/* ---------- export ---------- */

const FORMATS = ["json", "csv", "html", "pdf", "png", "jpeg"] as const;
type Format = (typeof FORMATS)[number];

function ExportCard() {
  const state = useApp();
  const t = useT();
  const [format, setFormat] = useState<Format>("json");
  const [days, setDays] = useState(30);
  const [busy, setBusy] = useState(false);
  const sheet = useRef<HTMLDivElement>(null);
  const isImage = ["pdf", "png", "jpeg"].includes(format);

  const run = async () => {
    setBusy(true);
    try {
      if (format === "json")
        download(
          new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }),
          fileName("json"),
        );
      // The leading mark makes Excel read accents and emoji correctly.
      else if (format === "csv")
        download(new Blob(["\uFEFF", toCsv(state)], { type: "text/csv" }), fileName("csv"));
      else if (format === "html")
        download(new Blob([toHtml(state)], { type: "text/html" }), fileName("html"));
      else if (sheet.current) {
        const { toJpeg, toPng } = await import("html-to-image");
        const node = sheet.current;
        const opts = { pixelRatio: 2, quality: 0.95 };
        if (format === "png") download(await toPng(node, opts), fileName("png"));
        else {
          const url = await toJpeg(node, opts);
          if (format === "jpeg") download(url, fileName("jpg"));
          else {
            const { jsPDF } = await import("jspdf");
            const size: [number, number] = [node.offsetWidth, node.offsetHeight];
            const pdf = new jsPDF({
              unit: "px",
              hotfixes: ["px_scaling"],
              format: size,
              orientation: size[0] > size[1] ? "l" : "p",
            });
            pdf.addImage(url, "JPEG", 0, 0, ...size);
            download(pdf.output("blob"), fileName("pdf"));
          }
        }
      }
    } catch {
      toast.error(t("The export didn’t work. Try another format."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel title={t("Export data")}>
      <Segmented
        label={t("Format")}
        value={format}
        onChange={setFormat}
        className="w-full [&_button]:flex-1"
        options={FORMATS.map((f) => ({ value: f, label: f.toUpperCase() }))}
      />
      <div className="my-3 flex min-h-10 flex-wrap items-center gap-3 text-sm text-muted-foreground">
        {isImage ? (
          <Segmented
            label={t("Days shown")}
            value={days}
            onChange={setDays}
            options={[7, 30, 90].map((n) => ({ value: n, label: t("{n} days", { n }) }))}
          />
        ) : format === "json" ? (
          t("A full backup, including goals, routines and settings.")
        ) : (
          t("Every entry, with its date, times and category.")
        )}
      </div>
      <Button className="h-12 w-full text-base" onClick={run} disabled={busy}>
        <Download aria-hidden /> {busy ? t("Preparing…") : t("Export")}
      </Button>
      {isImage && (
        <div className="fixed top-0 left-[-9999px]" aria-hidden inert>
          <Poster ref={sheet} days={days} />
        </div>
      )}
    </Panel>
  );
}

/** The picture behind PNG, JPEG and PDF exports. */
function Poster({ days, ref }: { days: number; ref: React.Ref<HTMLDivElement> }) {
  const { settings, entries } = useApp();
  const t = useT();
  const lang = useLang();
  const today = dayOf(useNowMin(), settings.dayStart);
  const from = today - days + 1;
  const shown = clip(
    entries,
    dayStart(from, settings.dayStart),
    dayStart(today + 1, settings.dayStart),
  );
  return (
    <div
      ref={ref}
      className="w-[1400px] p-10 text-ink"
      style={{ background: "linear-gradient(#fcc6f4, #fdeedd 60%, #fdfbf6)" }}
    >
      <p className="font-doodle text-7xl leading-none text-plum">
        {t("Track your time")}
      </p>
      <p className="mt-2 mb-6 text-xl font-semibold">
        {dayLabel(from, lang)} – {dayLabel(today, lang)} {isoDay(today).slice(0, 4)}
      </p>
      <div className="grid grid-cols-[1fr_340px] items-start gap-6">
        <Panel>
          <TimeGrid endDay={today} days={days} tool={null} interactive={false} />
        </Panel>
        {shown.length > 0 && <Donut entries={shown} from={from} to={today} />}
      </div>
    </div>
  );
}

/* ---------- clear ---------- */

function ClearCard() {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <Panel className="sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <p className="mb-3 max-w-prose text-sm text-muted-foreground sm:mb-0">
        {t("Your data lives only in this browser, on this device. Clearing your browser’s site data deletes it, so export a JSON backup now and then.")}
      </p>
      <Button variant="destructive" className="h-9 px-4" onClick={() => setOpen(true)}>
        {t("Delete all tracked time")}
      </Button>
      <Confirm
        open={open}
        onClose={() => setOpen(false)}
        title={t("Delete all tracked time?")}
        text={t("This removes every entry, goal and routine. Your categories and settings stay.")}
        action={t("Delete everything")}
        onConfirm={() => {
          actions.clearAll();
          setOpen(false);
          toast(t("Everything was deleted"), {
            duration: 15000,
            action: { label: t("Undo"), onClick: actions.undo },
          });
        }}
      />
    </Panel>
  );
}

function Confirm({
  open,
  onClose,
  title,
  text,
  action,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  text: string;
  action: string;
  onConfirm: () => void;
}) {
  const t = useT();
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{text}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t("Cancel")}
          </Button>
          <Button onClick={onConfirm}>{action}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
