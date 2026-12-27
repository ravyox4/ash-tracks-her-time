"use client";

import { useStore } from "./store";

/** English text is the key. TypeScript reports any text missing from here. */
const de = {
  // Navigation and timer
  Main: "Hauptmenü",
  Track: "Erfassen",
  Insights: "Auswertung",
  "Goals & routines": "Ziele & Routinen",
  Settings: "Einstellungen",
  Timer: "Timer",
  "Live timer": "Live-Timer",
  Start: "Start",
  "Stop timer": "Timer stoppen",
  "Stop and save": "Stoppen und speichern",
  Discard: "Verwerfen",
  "Leave the sample data first to start a timer.":
    "Verlasse zuerst die Beispieldaten, um einen Timer zu starten.",
  "Saved {x}": "{x} gespeichert",
  "Your last change could not be saved because this browser’s storage is full or blocked. Export a backup in Settings.":
    "Deine letzte Änderung konnte nicht gespeichert werden, weil der Browserspeicher voll oder blockiert ist. Exportiere eine Sicherung in den Einstellungen.",
  "This is sample data. Changes here are not saved, and your own data is untouched.":
    "Das sind Beispieldaten. Änderungen werden nicht gespeichert, deine eigenen Daten bleiben unberührt.",
  "Back to my data": "Zurück zu meinen Daten",

  // Track
  "Track your time": "Erfasse deine Zeit",
  "Days shown": "Angezeigte Tage",
  "{n} days": "{n} Tage",
  "1 day": "1 Tag",
  Earlier: "Früher",
  Later: "Später",
  Erase: "Löschen",
  Undo: "Rückgängig",
  "Pick a category above, then click or drag across the hours to colour them in.":
    "Wähle oben eine Kategorie und klicke oder ziehe dann über die Stunden, um sie einzufärben.",
  "See it with sample data": "Mit Beispieldaten ansehen",
  "Cell size": "Feldgröße",
  Hourly: "Stündlich",
  Look: "Stil",
  Blocks: "Blöcke",
  Stars: "Sterne",
  Line: "Linie",
  "Your hours": "Deine Stunden",
  Date: "Datum",
  Empty: "Leer",
  Today: "Heute",
  "See insights": "Zur Auswertung",
  "of 24h tracked": "von 24h erfasst",
  "Nothing tracked yet today.": "Heute noch nichts erfasst.",
  "Log exact times": "Genaue Zeiten eintragen",
  "Down to the minute. This replaces anything already tracked in that time.":
    "Auf die Minute genau. Bereits Erfasstes in dieser Zeit wird ersetzt.",
  Category: "Kategorie",
  End: "Ende",
  Save: "Speichern",
  "That start time is still in the future.":
    "Diese Startzeit liegt noch in der Zukunft.",
  "ends the next day": "endet am nächsten Tag",

  // Insights
  "see it 12 different ways": "12 Blicke auf deine Zeit",
  "Date range": "Zeitraum",
  All: "Alles",
  "Nothing tracked in this range. Try a longer one.":
    "In diesem Zeitraum ist nichts erfasst. Wähle einen längeren.",
  "Your charts appear here once you’ve coloured in some hours.":
    "Deine Diagramme erscheinen hier, sobald du Stunden eingefärbt hast.",
  "Start tracking": "Jetzt erfassen",
  "Seconds of your life, tracked": "Sekunden deines Lebens, erfasst",
  "Seconds of your life, tracked. Counting now.":
    "Sekunden deines Lebens, erfasst. Läuft gerade.",
  "Hours by category": "Stunden pro Kategorie",
  "Share of your time": "Anteil deiner Zeit",
  total: "gesamt",
  "Your constellation": "Dein Sternbild",
  "When you do it": "Wann du es tust",
  "Head to head": "Direktvergleich",
  "First category": "Erste Kategorie",
  "Second category": "Zweite Kategorie",
  "Pick two categories you’ve tracked to compare them.":
    "Wähle zwei erfasste Kategorien, um sie zu vergleichen.",
  "{a} took {x}× as much time as {b}.":
    "{a} hat {x}× so viel Zeit gebraucht wie {b}.",
  "Your year": "Dein Jahr",
  "Over time": "Im Zeitverlauf",
  "Group by": "Gruppieren nach",
  Weekly: "Wöchentlich",
  Daily: "Täglich",
  "Week of {d}": "Woche ab {d}",
  "Pick up to {n} categories to compare them.":
    "Wähle bis zu {n} Kategorien zum Vergleichen.",
  "An average week": "Eine typische Woche",
  "A typical day": "Ein typischer Tag",
  "What you do most in each hour": "Was du in jeder Stunde am meisten tust",
  "Tracked per day": "Erfasst pro Tag",
  "Days tracked": "Erfasste Tage",
  "Longest streak": "Längste Serie",
  "Longest stretch": "Längster Abschnitt",
  "The numbers": "Die Zahlen",
  Time: "Zeit",
  Share: "Anteil",
  "Per day": "Pro Tag",
  "Vs. period before": "Zum Zeitraum davor",

  // Goals and routines
  "track goals & routines": "Ziele & Routinen",
  Goals: "Ziele",
  Routines: "Routinen",
  today: "heute",
  "this week": "diese Woche",
  "Add goal": "Ziel hinzufügen",
  "How much time do you want to spend on something?":
    "Wie viel Zeit möchtest du für etwas aufwenden?",
  "No goals yet. Try something like 8 hours of sleep a day, or 2 hours of hobbies a week.":
    "Noch keine Ziele. Wie wäre es mit 8 Stunden Schlaf am Tag oder 2 Stunden Hobbys pro Woche?",
  "Delete goal: {x}": "Ziel löschen: {x}",
  Hours: "Stunden",
  "How often": "Wie oft",
  "Every day": "Jeden Tag",
  "Every week": "Jede Woche",
  Weekdays: "Werktags",
  Weekends: "Am Wochenende",
  "Add routine": "Routine hinzufügen",
  "Routines colour themselves in as their time passes. They never replace anything you tracked yourself.":
    "Routinen färben sich von selbst ein, während die Zeit vergeht. Sie ersetzen nie, was du selbst erfasst hast.",
  "No routines yet. Add things you do at the same time each day, like sleep, and they’ll be logged for you.":
    "Noch keine Routinen. Füge hinzu, was du immer zur gleichen Zeit tust, zum Beispiel Schlaf, und es wird für dich eingetragen.",
  "Delete routine: {x}": "Routine löschen: {x}",
  "Starts on": "Beginnt am",
  "Fill gaps in the last 7 days": "Lücken der letzten 7 Tage füllen",
  "Filled {x} from your routines": "{x} aus deinen Routinen ergänzt",
  "No empty time matched your routines.":
    "Keine freie Zeit passte zu deinen Routinen.",

  // Settings
  "customize it": "Mach es zu deinem",
  "Look and feel": "Aussehen",
  Theme: "Design",
  Light: "Hell",
  Dark: "Dunkel",
  "Grid style": "Rasterstil",
  "How you track": "So erfasst du",
  "Day start time": "Tagesbeginn",
  Custom: "Eigene Stunde",
  Language: "Sprache",
  Categories: "Kategorien",
  "New category": "Neue Kategorie",
  "Add category": "Kategorie hinzufügen",
  "Category name": "Name der Kategorie",
  "Color for {x}": "Farbe für {x}",
  "Delete {x}": "{x} löschen",
  "Deleted {x}": "{x} gelöscht",
  "Delete {x}?": "{x} löschen?",
  "Delete category": "Kategorie löschen",
  "This also removes the {x} tracked in it, and its goals and routines.":
    "Damit werden auch die darin erfassten {x} sowie zugehörige Ziele und Routinen entfernt.",
  "Import data": "Daten importieren",
  "Choose CSV, HTML, Excel or JSON files":
    "CSV-, HTML-, Excel- oder JSON-Dateien wählen",
  "You’ll see what was found before anything changes. A JSON backup from this app replaces everything, other files are added to what you have.":
    "Du siehst zuerst, was gefunden wurde. Eine JSON-Sicherung dieser App ersetzt alles, andere Dateien werden ergänzt.",
  "Couldn’t find any tracked time in that file. It needs Date, Start, End and Category columns, or a grid with dates down the side and hours across the top.":
    "In dieser Datei wurde keine erfasste Zeit gefunden. Sie braucht die Spalten Datum, Start, Ende und Kategorie oder ein Raster mit Tagen links und Stunden oben.",
  "Import finished": "Import abgeschlossen",
  "Restore this backup?": "Diese Sicherung wiederherstellen?",
  "Add this data?": "Diese Daten hinzufügen?",
  "It holds {x} of tracked time and replaces everything you have now.":
    "Sie enthält {x} erfasste Zeit und ersetzt alles, was du jetzt hast.",
  "Found {x} in {n} entries. Where times overlap, the imported ones win.":
    "{x} in {n} Einträgen gefunden. Bei Überschneidungen gelten die importierten.",
  "{n} rows or files couldn’t be read and will be skipped.":
    "{n} Zeilen oder Dateien waren nicht lesbar und werden übersprungen.",
  "Restore backup": "Wiederherstellen",
  "Add data": "Hinzufügen",
  "Export data": "Daten exportieren",
  Format: "Format",
  Export: "Exportieren",
  "Preparing…": "Wird vorbereitet…",
  "A full backup, including goals, routines and settings.":
    "Eine vollständige Sicherung mit Zielen, Routinen und Einstellungen.",
  "Every entry, with its date, times and category.":
    "Alle Einträge mit Datum, Zeiten und Kategorie.",
  "The export didn’t work. Try another format.":
    "Der Export hat nicht geklappt. Versuche ein anderes Format.",
  "Your data lives only in this browser, on this device. Clearing your browser’s site data deletes it, so export a JSON backup now and then.":
    "Deine Daten liegen nur in diesem Browser auf diesem Gerät. Wer die Websitedaten löscht, löscht auch sie. Exportiere ab und zu eine JSON-Sicherung.",
  "Delete all tracked time": "Alle erfassten Zeiten löschen",
  "Delete all tracked time?": "Alle erfassten Zeiten löschen?",
  "This removes every entry, goal and routine. Your categories and settings stay.":
    "Alle Einträge, Ziele und Routinen werden entfernt. Kategorien und Einstellungen bleiben.",
  "Delete everything": "Alles löschen",
  "Everything was deleted": "Alles wurde gelöscht",
  Cancel: "Abbrechen",
};

export type Text = keyof typeof de;
export type Lang = "en" | "de";

export const useLang = (): Lang => useStore()?.settings.lang ?? "en";

export function useT() {
  const lang = useLang();
  return (text: Text, vars: Record<string, string | number> = {}) =>
    (lang === "de" ? de[text] : text).replace(/\{(\w+)\}/g, (whole, key) =>
      String(vars[key] ?? whole),
    );
}
