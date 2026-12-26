# Qassa

[English](README.md) | [العربية](README.ar.md)

[![Drei Barberpfosten zeigen den Tag: gestreift ist belegt, weiß ist frei. Daneben das Terminbuch](docs/qassa.jpg)](https://alfares8.github.io/qassa-booking/?lang=de)

Online-Termine für einen Barbershop mit drei Stühlen. Jeder Barber hat einen Pfosten, und der Pfosten ist sein Tag vom Öffnen bis zum Schließen. Gestreift ist belegt, weiß ist frei. Der Kunde zieht eine rote Marke auf eine freie Stelle, schreibt seinen Namen und bucht.

Zum Ausprobieren die [Kundenseite](https://alfares8.github.io/qassa-booking/?lang=de) öffnen und das [Terminbuch](https://alfares8.github.io/qassa-booking/?view=shop&lang=de) in einem zweiten Fenster danebenlegen.

## Der Weg einer Buchung

1. Die Seite schickt Leistung, Barber, Tag, Beginn und Namen. Preis und Dauer fehlen absichtlich, eine Anfrage damit wird abgelehnt.
2. Der Server prüft Öffnungszeiten, Pausen und die Feiertage in Niedersachsen und ob die Zeit schon vorbei ist.
3. SQLite speichert für jede Viertelstunde auf dem Stuhl eine Zeile. Tag, Barber und Minute bilden den Primärschlüssel. Wer einen Moment später kommt, bekommt deshalb einen 409 und die nächste freie Zeit angeboten. Im Test fragen zwanzig Kunden gleichzeitig nach derselben Zeit, und einer bekommt sie.
4. Alle offenen Seiten erfahren, dass sich der Tag geändert hat, und laden ihn neu. Kunden sehen nur, wann ein Barber belegt ist. Die Namen stehen im Terminbuch, und das verlangt den Schlüssel des Salons.

## Für einen anderen Salon

Leistungen, Preise, Barber, Öffnungszeiten und Pausen stehen in `packages/core/src/shop.ts`. Die Texte liegen in `apps/web/src/i18n`, eine Datei für jede der zwölf Sprachen.

```bash
npm install
cp apps/api/.env.example apps/api/.env   # in SHOP_KEY gehört ein langer Zufallstext
npm run dev:api
```

Und in einem zweiten Terminal:

```bash
VITE_API_URL=http://localhost:4000 npm run dev:web
```

Voraussetzung ist Node.js ab Version 22.13. Kunden öffnen `http://localhost:5173`, der Salon `http://localhost:5173/?view=shop`. Ohne `VITE_API_URL` läuft die Seite mit erfundenen Daten und ohne Server. Die Tests startet `npm test`.

## Code

`packages/core` kennt die Regeln und weiß nichts von Browser oder Datenbank. `apps/web` (React, Tailwind CSS, GSAP, Framer Motion) und `apps/api` (Express, SQLite) benutzen es beide. Die Demo auch, und ihr Speicher muss dieselben Tests bestehen wie die echte Datenbank.

## Was fehlt

Vor allem Benutzerkonten: Ein gemeinsamer Schlüssel öffnet das Terminbuch, das ist zu wenig für einen Salon mit wechselndem Personal. Erinnerungen per E-Mail oder SMS gibt es auch nicht. Neun der zwölf Übersetzungen warten noch auf einen Muttersprachler, Arabisch, Englisch und Deutsch sind Korrektur gelesen.

Hinter der veröffentlichten Seite steht kein Server. Ihre Termine bleiben im Browser und sind nach dem Neuladen weg.

Gebaut mit Hilfe von Claude (KI).
