"use client";

import { cn } from "cn";
import {
  useCallback,
  useState,
  useSyncExternalStore,
  type FocusEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { inkOn, useApp, type Category } from "@/lib/store";

/* ---------- cards and headings ---------- */

export function Panel({
  title,
  aside,
  className,
  children,
}: {
  title?: string;
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        "flex min-w-0 flex-col rounded-3xl bg-card p-4 text-card-foreground shadow-[0_10px_28px_-12px_rgb(53_17_47/0.45)] sm:p-5",
        className,
      )}
    >
      {(title || aside) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          {title && <h2 className="text-base font-bold">{title}</h2>}
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}

export const PageTitle = ({ children }: { children: ReactNode }) => (
  <h1 className="font-heading text-4xl font-bold tracking-tight text-ink sm:text-6xl">
    {children}
  </h1>
);

export const Dot = ({ color }: { color: string }) => (
  <span
    aria-hidden
    className="inline-block size-2.5 shrink-0 rounded-full"
    style={{ background: color }}
  />
);

/* ---------- controls ---------- */

export function Segmented<T extends string | number>({
  label,
  value,
  options,
  onChange,
  className,
}: {
  label: string;
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <ToggleGroup
      aria-label={label}
      value={[String(value)]}
      onValueChange={(next) => {
        const hit = options.find((o) => String(o.value) === next[0]);
        if (hit) onChange(hit.value);
      }}
      className={cn("max-w-full flex-wrap rounded-xl bg-muted p-1", className)}
      spacing={1}
    >
      {options.map((o) => (
        <ToggleGroupItem
          key={o.value}
          value={String(o.value)}
          className="h-8 rounded-lg px-3 font-semibold text-muted-foreground aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-sm dark:aria-pressed:bg-[#4a4a4a]"
        >
          {o.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

export function Chip({
  cat,
  active,
  onClick,
  hint,
}: {
  cat: Category;
  active: boolean;
  onClick: () => void;
  hint?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "flex h-9 max-w-64 items-center gap-2 rounded-full px-3.5 text-sm font-semibold outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring",
        !active && "bg-muted text-foreground hover:bg-accent",
      )}
      style={
        active ? { background: cat.color, color: inkOn(cat.color) } : undefined
      }
    >
      <Dot color={active ? inkOn(cat.color) : cat.color} />
      <span className="truncate">{cat.name}</span>
      {hint && (
        <kbd className="font-sans text-xs opacity-60 max-sm:hidden">{hint}</kbd>
      )}
    </button>
  );
}

export function CategorySelect({
  value,
  onChange,
  label,
  className,
}: {
  value: string;
  onChange: (id: string) => void;
  label: string;
  className?: string;
}) {
  const { categories } = useApp();
  const items = categories.map((c) => ({
    value: c.id,
    label: (
      <span className="flex min-w-0 items-center gap-2">
        <Dot color={c.color} />
        <span className="truncate">{c.name}</span>
      </span>
    ),
  }));
  return (
    <Select
      items={items}
      value={value}
      onValueChange={(v) => v && onChange(v)}
    >
      <SelectTrigger aria-label={label} className={cn("h-9 min-w-0", className)}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false}>
        {items.map((i) => (
          <SelectItem key={i.value} value={i.value} className="py-1.5">
            {i.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/* ---------- one tooltip shared by every chart ---------- */

type TipRow = { color?: string; value: string; label?: string };
type Tip = { x: number; y: number; title: string; rows: TipRow[] } | null;
let tip: Tip = null;
const tipListeners = new Set<() => void>();

export function setTip(next: Tip) {
  if (!next && !tip) return;
  tip = next;
  tipListeners.forEach((l) => l());
}

/** Spread onto any mark to give it a tooltip on hover and keyboard focus. */
export function tipProps(title: string, rows: TipRow[]) {
  return {
    tabIndex: 0,
    role: "img",
    "aria-label": `${title}: ${rows.map((r) => `${r.label ?? ""} ${r.value}`.trim()).join(", ")}`,
    onPointerMove: (e: PointerEvent) =>
      setTip({ x: e.clientX, y: e.clientY, title, rows }),
    onPointerLeave: () => setTip(null),
    onFocus: (e: FocusEvent) => {
      if (!e.currentTarget.matches(":focus-visible")) return;
      const r = e.currentTarget.getBoundingClientRect();
      setTip({ x: r.x + r.width / 2, y: r.y + 8, title, rows });
    },
    onBlur: () => setTip(null),
  };
}

export function TipLayer() {
  const now = useSyncExternalStore(
    (cb) => {
      tipListeners.add(cb);
      return () => tipListeners.delete(cb);
    },
    () => tip,
    () => null,
  );
  if (!now) return null;
  const right = now.x > window.innerWidth - 220;
  const below = now.y < 140;
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed z-[60] w-max max-w-56 rounded-xl bg-popover px-3 py-2 text-sm text-popover-foreground shadow-lg ring-1 ring-foreground/15"
      style={{
        left: now.x + (right ? -14 : 14),
        top: now.y + (below ? 16 : -12),
        transform: `translate(${right ? "-100%" : "0"}, ${below ? "0" : "-100%"})`,
      }}
    >
      <p className="text-xs text-muted-foreground">{now.title}</p>
      {now.rows.map((r, i) => (
        <p key={i} className="flex items-center gap-2">
          {r.color && (
            <span
              className="h-1 w-3 shrink-0 rounded-full"
              style={{ background: r.color }}
            />
          )}
          <span className="font-bold tabular-nums">{r.value}</span>
          {r.label && (
            <span className="truncate text-muted-foreground">{r.label}</span>
          )}
        </p>
      ))}
    </div>
  );
}

/* ---------- measuring ---------- */

export function useWidth() {
  const [width, setWidth] = useState(0);
  const ref = useCallback((node: HTMLElement | null) => {
    if (!node) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(node);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}
