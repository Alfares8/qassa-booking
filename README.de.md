# Qassa

[English](README.md) | [العربية](README.ar.md)

[![Drei Barberpfosten zeigen den Tag: gestreift ist belegt, weiß ist frei. Daneben das Terminbuch](docs/qassa.jpg)](https://alfares8.github.io/qassa-booking/?lang=de)

**Ausprobieren: <https://alfares8.github.io/qassa-booking/?lang=de>**

Terminbuchung für Barbershops. Jeder Barber hat einen Pfosten, und der Pfosten ist der Tag: gestreift ist belegt, weiß ist frei. Kunden ziehen eine rote Marke auf eine freie Stelle und buchen. Der Termin steht sofort im Buch des Salons.

Wer beide Seiten sehen will, öffnet die Kundenseite und das Terminbuch in zwei Fenstern. Sie bleiben im Gleichschritt.

## Aufbau

| Ordner | Aufgabe | Werkzeuge |
| --- | --- | --- |
| `packages/core` | Öffnungszeiten, Feiertage, freie Zeiten, Buchungsregeln | TypeScript, Zod |
| `apps/web` | Kundenseite und Terminbuch | React, TypeScript, Tailwind CSS, GSAP, Framer Motion |
| `apps/api` | Buchungen, Terminbuch, Live-Aktualisierung | Node.js, Express, SQLite |

## Starten

Voraussetzung ist Node.js ab Version 22.13.

```bash
npm install
cp apps/api/.env.example apps/api/.env
npm run dev:api
```

In `SHOP_KEY` gehört ein eigener langer Zufallstext. In einem zweiten Terminal:

```bash
VITE_API_URL=http://localhost:4000 npm run dev:web
```

Kunden nutzen `http://localhost:5173`, der Salon `http://localhost:5173/?view=shop` mit seinem Schlüssel. Ohne `VITE_API_URL` läuft die Seite als Demo mit erfundenen Daten. Tests startet `npm test`.

## Warum so gebaut

- **Doppelte Buchungen verhindert die Datenbank.** Jede Viertelstunde auf einem Stuhl ist eine Zeile mit Primärschlüssel. Wollen zwanzig Kunden gleichzeitig dieselbe Zeit, bekommt sie genau einer.
- **Kunden erfahren nie Namen.** Sie sehen nur, wann ein Barber belegt ist.
- **Live-Meldungen enthalten keine Daten.** Der Server sagt nur, dass sich der Tag geändert hat. Jede Seite fragt dann ab, was sie sehen darf.
- **Preis und Dauer bestimmt der Server.** Eine Anfrage mit eigenen Werten wird abgelehnt.
- **Die Demo nutzt dieselben Regeln wie der Server.** Beide Speicher müssen dieselben Tests bestehen.
- **Zwölf Sprachen, je eine Datei.** Fehlt ein Text, bricht der Build ab.

## Grenzen

- Die veröffentlichte Seite ist eine Demo. Ihre Termine liegen nur im Browser und sind nach dem Neuladen weg. Die API läuft auf dem eigenen Rechner oder bei jedem Node.js-Hoster.
- Ein gemeinsamer Schlüssel öffnet das Terminbuch. Ein Salon mit Personal bräuchte Benutzerkonten.
- Erinnerungen per E-Mail oder SMS gibt es nicht.
- Die neun Übersetzungen außer Arabisch, Englisch und Deutsch sollte ein Muttersprachler lesen, bevor ein echter Salon sie nutzt.

Gebaut mit Hilfe von Claude (KI).
