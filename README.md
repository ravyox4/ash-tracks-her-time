# Ash tracks her time

Colour in your hours, then see where they went. Built with Next.js, Tailwind CSS v4 and shadcn/ui.

## Run it

```
npm install
npm run dev
```

Then open http://localhost:3000.

## What's inside

- **Track**: paint hours, half hours or quarter hours on a grid, log exact times, or run a live timer. Keys `1`–`0` pick a category, `E` erases, `Ctrl+Z` undoes.
- **Insights**: twelve charts over any date range.
- **Goals & routines**: daily or weekly goals, and routines that log themselves as time passes.
- **Settings**: theme, grid style, day start, language, categories, import and export.

## Where the data lives

Everything is stored in the browser's `localStorage`, on one device. There is no account or server. Use **Settings → Export data → JSON** for backups and to move to another device.

## Code map

| Path | What it does |
| --- | --- |
| `src/lib/entries.ts` | Painting, gap filling and totals on the list of time entries |
| `src/lib/store.ts` | App state, saving, undo and React hooks |
| `src/lib/io.ts` | Import and export |
| `src/lib/i18n.ts` | English and German text |
| `src/components/time-grid.tsx` | The paintable grid |
| `src/components/charts.tsx` | All charts |
