import { paint, type Entry, type Paint } from "./entries";
import type { Category, State } from "./store";
import { DAY, nowMin, weekdayOf } from "./time";

/** Made-up but believable data, so the charts can be tried before tracking. */
export function makeSample(categories: Category[]): Partial<State> {
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const pick = <T,>(options: T[]) => options[Math.floor(rnd() * options.length)];

  const now = nowMin();
  const today = Math.floor(now / DAY);
  const ranges: Paint[] = [];
  for (let day = today - 150; day <= today; day++) {
    const weekend = weekdayOf(day) >= 5;
    const add = (from: number, to: number, c: string) =>
      ranges.push({ s: day * DAY + from * 60, e: day * DAY + to * 60, c });
    const wake = weekend ? pick([8, 9, 9.5]) : pick([6.5, 7, 7]);
    add(0, wake, "sleep");
    add(wake, wake + 1, "eat");
    if (weekend) {
      const trip = rnd() < 0.12;
      add(wake + 1, 13, trip ? "travel" : pick(["hobbies", "exercise", "family", "relaxation"]));
      add(13, 14, "eat");
      add(14, 18, trip ? "travel" : pick(["friends", "hobbies", "family", "dating"]));
      add(18, 23, pick(["friends", "dating", "relaxation", "family"]));
    } else {
      add(wake + 1, 12, "work");
      add(12, 13, "eat");
      add(13, pick([16, 17, 17, 18]), "work");
      add(18, 19, pick(["exercise", "exercise", "eat", "friends"]));
      add(19, 20, "eat");
      add(20, 22, pick(["hobbies", "relaxation", "dating", "friends", "family"]));
      add(22, 23, pick(["relaxation", "hobbies"]));
    }
    add(23, 24, "sleep");
  }
  const entries: Entry[] = paint(
    [],
    ranges
      .filter((r) => r.s < now)
      .map((r) => ({ ...r, e: Math.min(r.e, now) })),
  );
  return {
    categories,
    entries,
    goals: [
      { id: "g1", c: "work", hours: 40, period: "week" },
      { id: "g2", c: "sleep", hours: 8, period: "day" },
      { id: "g3", c: "exercise", hours: 4, period: "week" },
    ],
    routines: [
      { id: "r1", c: "sleep", start: 23 * 60, end: 7 * 60, days: [0, 1, 2, 3, 4, 5, 6] },
      { id: "r2", c: "hobbies", start: 16 * 60, end: 18 * 60, days: [0] },
    ],
  };
}
