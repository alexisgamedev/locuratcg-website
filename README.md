# Qolqa TCG

A membership club for TCG collectors: members pay one monthly subscription (in PEN, via Culqi) and are automatically entered in every Pokémon and One Piece prize raffle while it is active. There are no points or tickets.

Rebuilt from the Base44 app at neon-lucky-vault-draw.base44.app as a standalone project. It uses the same framework the Base44 app used (TanStack Start + React + Tailwind), but has its own database and login, so it no longer depends on Base44.

The name comes from the Quechua word *qolqa*, vault. The project was previously called Locura TCG, and Pull Club before that; the repository and the `pullclub.db` database file keep their old names.

## Where we are

_Last updated: 2026-12-23._

**Season zero ("Temporada 0").** The plan is one raffle a week, with the 4th of each cycle carrying the most valuable prize.

| Area | State |
| --- | --- |
| Membership | One plan: S/ 30 a month at launch (regular price S/ 50). Each payment covers 30 days. |
| Raffles | Every active member is in every live raffle automatically, with equal odds. |
| Home page | The hero features the live raffle with the highest prize value (ties: the one that draws first). |
| Admin | Create, edit, publish, draw and delete raffles, and upload prize images. |
| Language and currency | Peruvian Spanish; all amounts in soles. |
| Payments | Culqi checkout is built; no end-to-end payment test is on record yet. |

**Before launch**

1. **Publish new raffles.** The sample raffles had draw dates in November 2026. On a new database they are drawn as soon as the site loads, with no participants, so the home page shows "El próximo sorteo está por salir".
2. **Remove the sample data.** The seed includes three made-up past winners (Marcus T., Jules L., Ana R.), shown under "Miembros reales". The admin area can't delete drawn raffles, so take them out of `src/server/seed-raffles.json` and any existing database.
3. **Check prize values.** The sample values were entered in dollars and only the label changed to soles. Re-enter any that are still in use.
4. **Test a Culqi payment** end to end with test keys.
5. **Set up email.** Password resets are not emailed, and the FAQ promises that winners are announced by email, which nothing does yet.

See also [Not done yet](#not-done-yet).

## Run it

```bash
npm install
cp .env.example .env     # add Culqi keys when you have them
npm run dev              # http://localhost:3000
```

On first start it creates `data/pullclub.db` (SQLite) and loads the 8 raffles from the original site.

## Admin

Go to `/admin` to create, edit, publish, unpublish, draw and delete raffles, and upload prize images.

Access is limited to the emails in the `ADMIN_EMAILS` environment variable (comma-separated). Register a normal account with that email, set the variable (in `.env` locally, or in your host's variables), and an **Admin** link appears in the header.

- **Save as draft** keeps a raffle hidden; **Publish** puts it on the site.
- Live raffles are drawn automatically once their draw date passes (the next time anyone loads the raffles), or right away with **Draw winner now**. Every member whose paid period is still running has one chance, and one is picked at random. The members who took part are saved with the raffle.
- Uploaded images are stored in an `uploads` folder next to the database, so on Railway they live on the volume too.
- Draft and live raffles can be deleted; drawn raffles can't be edited or deleted.

## Useful commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run build` then `npm start` | Production build and server |
| `npm run typecheck` | TypeScript check |
| `npm run grant -- you@example.com 30` | Give an account a membership for that many days without paying (testing, comps) |
| `npm run draw` | Draw every live raffle whose draw date has passed (the site also does this automatically) |
| `npm run draw -- <raffleId>` | Draw one raffle right now |

## Where things are

```
src/
  routes/                 one file per page (file-based routing)
    index.tsx             home (hero, live raffles, plan, winners, FAQ)
    raffles/index.tsx     /raffles
    raffles/$raffleId.tsx /raffles/:id, with the "you're in" panel
    membership.tsx        the plan + Culqi checkout
    winners.tsx, rules.tsx
    login / register / forgot-password / reset-password
    _authed.tsx           guard: pages under _authed/ need a signed-in user
    _authed/dashboard.tsx "My account"
    admin.tsx, admin/      admin area (raffles list, create/edit form)
    uploads/$file.ts      serves uploaded prize images
  components/             header, footer, raffle card, countdown, etc.
  lib/plan.ts             the single plan: regular and discounted price — edit it here
  lib/utils.ts            formatSoles() and class-name helper
  lib/culqi.ts            opens Culqi Checkout in the browser
  server/functions.ts     backend logic for members (server functions)
  server/admin-functions.ts  backend logic for the admin area
  server/draw.server.ts   winner draws
  server/db.server.ts     SQLite schema + first-run seed
  server/auth.server.ts   password hashing + session cookies
  server/culqi.server.ts  charges the card token with your secret key
  styles.css              theme colours, fonts, gold/foil effects
scripts/                  draw + grant CLI tools
```

## Not done yet

- **Monthly renewals.** Each payment covers 30 days and nothing charges the next month automatically: members renew from the membership page, and a membership that runs out stops entering raffles. Culqi has a Subscriptions API for charging saved cards.
- **Emails.** Nothing is emailed. Password-reset links are printed to the server log, and winners are only shown on the site. For resets, plug a provider into `requestPasswordReset` in `src/server/functions.ts`.
- **Images** of the original raffles still point at `media.base44.com`. Re-upload them from the admin area before you shut down the Base44 app.
- **Week number.** Raffles don't store which week of the cycle they belong to, so the site can't show "Semana 2 de 4". If all four are live at once, the hero always shows the most valuable one, not this week's.
- **Tests.** There are no automated tests; `npm run typecheck` and `npm run build` are the only checks.
- Google sign-in and 2FA from Base44's login screens weren't carried over.
- SQLite needs a host with a persistent disk (Fly.io, Railway, a VPS). For serverless hosting, move to Postgres.

## Workflow

Branch from `main` with a descriptive English name (`feature/…`, `fix/…`, `docs/…`), open the PR against `main`, and delete the branch once the PR is closed. `develop` is no longer used and is behind `main`.
