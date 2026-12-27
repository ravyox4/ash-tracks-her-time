"use client";

import { cn } from "cn";
import {
  ChartPie,
  Grid3x3,
  Play,
  Settings,
  Square,
  Target,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { toast } from "sonner";
import { Dot, TipLayer } from "@/components/bits";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { useT } from "@/lib/i18n";
import {
  actions,
  useApp,
  useCategories,
  useIsSample,
  useNowMs,
  useSaveError,
  useStore,
} from "@/lib/store";
import { fmtDuration } from "@/lib/time";

const NAV = [
  { href: "/", label: "Track", icon: Grid3x3 },
  { href: "/insights", label: "Insights", icon: ChartPie },
  { href: "/plan", label: "Goals & routines", icon: Target },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

export function Shell({ children }: { children: ReactNode }) {
  const state = useStore();
  const theme = state?.settings.theme;
  const lang = state?.settings.lang;

  useEffect(() => {
    if (!theme || !lang) return;
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.lang = lang;
  }, [theme, lang]);

  useEffect(() => {
    actions.tick();
    const id = setInterval(actions.tick, 20_000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="mx-auto max-w-[1400px] px-3 pt-4 pb-28 sm:px-6 sm:pb-12">
      {state ? (
        <>
          <Header />
          <Banners />
          <main>{children}</main>
          <TipLayer />
        </>
      ) : (
        <p className="pt-24 text-center font-doodle text-5xl text-plum">
          ash tracks her time
        </p>
      )}
      <Toaster theme={theme ?? "dark"} position="bottom-right" mobileOffset={{ bottom: 88 }} />
    </div>
  );
}

function Header() {
  const path = usePathname();
  const t = useT();
  return (
    <header className="mb-8 flex items-center justify-between gap-4">
      <Link
        href="/"
        className="-rotate-2 rounded-lg font-doodle text-3xl leading-none text-plum outline-none focus-visible:ring-3 focus-visible:ring-plum"
      >
        ash tracks her time
      </Link>
      <nav
        aria-label={t("Main")}
        className="fixed inset-x-3 bottom-3 z-40 flex justify-around rounded-2xl bg-card p-1.5 text-card-foreground shadow-xl sm:static sm:gap-1 sm:shadow-md"
      >
        {NAV.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={path === href ? "page" : undefined}
            className={cn(
              "flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring max-lg:flex-col max-lg:gap-0.5 max-lg:text-xs",
              path === href
                ? "bg-muted"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className="size-4" aria-hidden />
            {t(label)}
          </Link>
        ))}
      </nav>
      <TimerPill />
    </header>
  );
}

export function useElapsed() {
  const { timer } = useApp();
  const now = useNowMs();
  if (!timer) return null;
  const s = Math.max(0, Math.floor((now - timer.at) / 1000));
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
}

export function useTimerControls() {
  const t = useT();
  const isSample = useIsSample();
  return {
    start(c: string) {
      if (isSample) toast(t("Leave the sample data first to start a timer."));
      else actions.startTimer(c);
    },
    stop() {
      const minutes = actions.stopTimer();
      toast.success(t("Saved {x}", { x: fmtDuration(minutes) }));
    },
  };
}

function TimerPill() {
  const { timer } = useApp();
  const cats = useCategories();
  const elapsed = useElapsed();
  const controls = useTimerControls();
  const t = useT();
  const cat = timer && cats.get(timer.c);

  if (!cat)
    return (
      <Button
        className="h-11 rounded-2xl bg-card px-4 text-card-foreground shadow-md hover:bg-muted"
        nativeButton={false}
        render={<Link href="/#timer" />}
      >
        <Play aria-hidden /> {t("Timer")}
      </Button>
    );
  return (
    <div className="flex h-11 items-center gap-2.5 rounded-2xl bg-card pr-1.5 pl-4 text-card-foreground shadow-md">
      <Dot color={cat.color} />
      <span className="max-w-24 truncate text-sm max-md:hidden">{cat.name}</span>
      <span className="font-bold tabular-nums">{elapsed}</span>
      <Button
        size="icon"
        variant="secondary"
        aria-label={t("Stop timer")}
        onClick={controls.stop}
      >
        <Square className="fill-current" aria-hidden />
      </Button>
    </div>
  );
}

function Banners() {
  const isSample = useIsSample();
  const failed = useSaveError();
  const t = useT();
  return (
    <>
      {failed && (
        <p
          role="alert"
          className="mb-6 rounded-2xl bg-[#c2280a] px-4 py-3 text-white"
        >
          {t(
            "Your last change could not be saved because this browser’s storage is full or blocked. Export a backup in Settings.",
          )}
        </p>
      )}
      {isSample && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#ffcb3d] py-2 pr-2 pl-4 text-[#2a1626]">
          <p>
            {t("This is sample data. Changes here are not saved, and your own data is untouched.")}
          </p>
          <Button
            className="bg-[#2a1626] text-white hover:bg-[#2a1626]/85"
            onClick={actions.hideSample}
          >
            {t("Back to my data")}
          </Button>
        </div>
      )}
    </>
  );
}
