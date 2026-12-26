# Qassa

[العربية](README.ar.md) | [Deutsch](README.de.md)

[![Three barber's poles show the day: stripes are taken, white is free. Next to them the diary of the shop](docs/qassa.jpg)](https://alfares8.github.io/qassa-booking/?lang=en)

**Try it: <https://alfares8.github.io/qassa-booking/?lang=en>**

Booking for barbershops. Every barber has a pole, and the pole is the day: stripes are taken, white is free. Customers drag a red marker to a free spot and book. The appointment arrives in the diary of the shop at once.

To see both sides at work, open the customer's page and the diary in two windows. They stay in step.

## What is where

| Folder | Job | Tools |
| --- | --- | --- |
| `packages/core` | Opening hours, public holidays, free times, booking rules | TypeScript, Zod |
| `apps/web` | The customer's page and the diary | React, TypeScript, Tailwind CSS, GSAP, Framer Motion |
| `apps/api` | Bookings, diary, live updates | Node.js, Express, SQLite |

## Run it

You need Node.js 22.13 or newer.

```bash
npm install
cp apps/api/.env.example apps/api/.env
npm run dev:api
```

Put a long random text of your own into `SHOP_KEY`. In a second terminal:

```bash
VITE_API_URL=http://localhost:4000 npm run dev:web
```

Customers use `http://localhost:5173`, the shop uses `http://localhost:5173/?view=shop` and its key. Without `VITE_API_URL` the page runs as a demo with made-up data.

```bash
npm test
npm run typecheck
npm run build
```

## Decisions worth knowing

- **The database rules out double bookings.** Every quarter of an hour in a chair is one row with a primary key. Twenty customers asking for the same time at the same moment get one yes and nineteen friendly answers, even with several server processes.
- **Customers never receive names.** They only learn when a barber is busy. Neighbouring appointments are joined, so nobody can tell one long visit from two short ones.
- **Live updates carry no data.** The server says "this day has changed" and each page asks for what it is allowed to see.
- **The server works out price and length.** A request that brings its own is refused.
- **Dates are calendar days, not moments.** Time zones and summer time cannot move an appointment.
- **The demo is not a mock-up.** It uses the same rules as the server, and both stores have to pass the same tests.
- **Twelve languages, one file each.** Copy `apps/web/src/i18n/en.ts`, translate it, add one line to `index.ts`. A missing text fails the build.

## API

| Request | Who | Answer |
| --- | --- | --- |
| `GET /api/days/:date` | anyone | Opening hours and busy times, no names |
| `GET /api/days/:date/events` | anyone | Server-sent events when the day changes |
| `POST /api/bookings` | anyone | Books a time, or 409 if it is gone |
| `DELETE /api/bookings/:id` | whoever knows the id | Cancels |
| `GET /api/shop/days/:date` | the shop, with its key | The diary with names |

## Limits

- The live page is a demo. GitHub Pages only serves files, so its appointments live in your browser and are gone after a reload. The API runs on your own computer or any Node.js host.
- One shared key opens the diary. A shop with staff would need accounts.
- There are no reminders by e-mail or text message.
- Only Arabic, English and German have been proofread. A native speaker should read the other languages before a real shop uses them.

Built with the help of Claude (AI).
