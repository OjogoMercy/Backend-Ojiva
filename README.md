# Backend

Express + Prisma (Postgres) API for tracking children's immunisations and growth.

## Setup

```sh
npm install
cp .env.example .env   # then fill it in
npx prisma generate
npm run db:deploy      # applies migrations to DATABASE_URL
npm run dev
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Run with reload |
| `npm run build` / `npm start` | Compile and run |
| `npm run typecheck` / `npm run lint` | Static checks |
| `npm test` | Run tests. **Deletes all data in `TEST_DATABASE_URL`.** |

## Routes

All under `/api`. Errors are `{ "status": "error", "message": "..." }`.
Routes marked * need `Authorization: Bearer <token>`.

| Route | Body |
| --- | --- |
| `POST /register` | `userName, email, password, code?` |
| `POST /login` | `email, password` |
| `POST /refresh`, `POST /logout` | `refreshToken` |
| `POST /requestOtp` | `email, type` (`REGISTRATION` or `RESET_PASSWORD`) |
| `POST /verifyOtp` | `email, type, code` |
| `POST /reset-password` | `email, code, password` |
| `GET /profile`*, `DELETE /profile`* | delete needs `password` |
| `PATCH /profile`* | `userName, phone`; changing `email` also needs `password` |
| `POST /children`*, `GET /children`* | `name, dateOfBirth, gender, doctor?, hospital?` |
| `GET`, `PATCH`, `DELETE /children/:childId`* | |
| `GET /children/:childId/growth-records`* | |
| `GET /children/:childId/immunisations`* | |
| `POST /growth-records`* | `childId, height, weight, date?` |
| `GET`, `PATCH`, `DELETE /growth-records/:id`* | |
| `POST /immunisations`* | `childId, vaccineId, dueDate, administered?` (default `true`), `administeredDate?` |
| `PATCH`, `DELETE /immunisations/:id`* | `administered, administeredDate, dueDate` |

List routes accept `?page=1&limit=20` (max 100). Without `limit` they return everything.

Set `REQUIRE_EMAIL_VERIFICATION=true` once your app collects a code at sign-up.

## Attempt limits

Counted per visitor, over 15 minutes: 30 for login, sign-up and passwords, 5 for code emails, 300 for renewals.

- `SITE_KEY`: set the same random key here and on the website's server. The website then sends each visitor's address
  (`X-Site-Key`, `X-Visitor-IP`). Without it, all website visitors share one limit.
- `TRUST_PROXY`: needed for the mobile app, whose requests come straight here through the host's proxies.
