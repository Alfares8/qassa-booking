# Qassa

[العربية](README.ar.md) | [Deutsch](README.de.md)

[![Three barber's poles show the day: stripes are taken, white is free. Next to them the diary of the shop](docs/qassa.jpg)](https://alfares8.github.io/qassa-booking/?lang=en)

Online booking for a barbershop with three chairs. Each barber has a pole, and the pole is his day from opening to closing time. Striped parts are taken, white parts are free. The customer drags a red marker to a free spot, types a name and books.

Try the [customer's page](https://alfares8.github.io/qassa-booking/?lang=en) with the [diary of the shop](https://alfares8.github.io/qassa-booking/?view=shop&lang=en) in a second window next to it.

## What happens to a booking

1. The page sends service, barber, day, start and name. Price and length are left out; a request that contains them is refused.
2. The server checks opening hours, breaks and the public holidays of Lower Saxony, and whether the time has already passed.
3. SQLite stores one row for every quarter of an hour in the chair. Day, barber and minute form the primary key, so whoever comes a moment later gets a 409 and is offered the nearest free time. In the tests twenty customers ask for the same time at once, and one of them gets it.
4. All open pages hear that the day has changed and load it again. Customers only learn when a barber is busy. The names are in the diary, and that needs the key of the shop.

## Using it for another shop

Services, prices, barbers, opening hours and breaks are in `packages/core/src/shop.ts`. The texts are in `apps/web/src/i18n`, one file for each of the twelve languages.

```bash
npm install
cp apps/api/.env.example apps/api/.env   # put a long random text into SHOP_KEY
npm run dev:api
```

And in a second terminal:

```bash
VITE_API_URL=http://localhost:4000 npm run dev:web
```

You need Node.js 22.13 or newer. Customers open `http://localhost:5173`, the shop opens `http://localhost:5173/?view=shop`. Without `VITE_API_URL` the page uses made-up data and no server. Tests start with `npm test`.

## Code

`packages/core` knows the rules and nothing about browsers or databases. `apps/web` (React, Tailwind CSS, GSAP, Framer Motion) and `apps/api` (Express, SQLite) both use it, and so does the demo, which has to pass the same store tests as the real database.

| Request | Who | Answer |
| --- | --- | --- |
| `GET /api/days/:date` | anyone | opening hours and busy times |
| `GET /api/days/:date/events` | anyone | an event whenever the day changes |
| `POST /api/bookings` | anyone | the booking, or 409 if the time is gone |
| `DELETE /api/bookings/:id` | whoever knows the id | cancels |
| `GET /api/shop/days/:date` | the shop, with its key | the diary with names |

## What is missing

Accounts, for a start: one shared key opens the diary, which is too little for a shop with changing staff. There are no reminders by e-mail or text message either. Nine of the twelve translations still need a native speaker; Arabic, English and German have been proofread.

The live page has no server behind it. Its appointments stay in your browser and are gone after a reload.

Built with the help of Claude (AI).
