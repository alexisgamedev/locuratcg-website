# Qolqa TCG

A membership club for TCG collectors: members pay one monthly subscription (in PEN, via Culqi) and are automatically entered in every Pokémon and One Piece prize raffle while it is active. There are no points or tickets. The site also has a store that sells PSA 10 graded cards to anyone with an account.

Rebuilt from the Base44 app at neon-lucky-vault-draw.base44.app as a standalone project. It uses the same framework the Base44 app used (TanStack Start + React + Tailwind), but has its own database and login, so it no longer depends on Base44.

The name comes from the Quechua word *qolqa*, vault. The project was previously called Locura TCG, and Pull Club before that; the repository and the `pullclub.db` database file keep their old names.

## Where we are

_Last updated: 2027-01-02._

**Season zero ("Temporada 0").** The plan is one raffle a week, with the 4th of each cycle carrying the most valuable prize. The site doesn't mention a schedule, so don't promise one in the copy.

| Area | State |
| --- | --- |
| Membership | One plan: S/ 29.90 a month at launch (regular price S/ 50). Each payment covers 30 days. Perks: every raffle, and 5% off slabs in the store. |
| Raffles | Every active member is in every live raffle automatically, with equal odds. The number of members is only visible in the admin area. |
| Home page | The hero features the live raffle with the highest prize value (ties: the one that draws first). Below the raffles come a store section (its photo, `public/store-slabs.webp`, is a placeholder) and the membership. A WhatsApp contact card closes the page. |
| Store | PSA 10 slabs only, at `/store`. Paid by card (Culqi) or by Yape/Plin arranged over WhatsApp. Flat-fee shipping or arranged pickup in Lima. |
| Admin | Raffles, slabs and store orders, with image uploads. |
| Language and currency | Peruvian Spanish; all amounts in soles. |
| Payments | Culqi checkout is built; no end-to-end payment test is on record yet. |

**Before launch**

1. **Clear the old sample raffles from the live database.** New databases start empty, but ones created before this change still hold 8 sample raffles, including three made-up winners shown under "Miembros reales". On the server, run `npm run remove-samples` to list them and `npm run remove-samples -- --yes` to delete them.
2. **Publish real raffles** from `/admin`, with prize values in soles. Until then the home page shows "Muy pronto, un nuevo premio".
3. **Test a Culqi payment** end to end with test keys.
4. **Set up the store.** Set the shipping fees in `src/lib/store.ts` (until then only pickup in Lima is offered) and `WHATSAPP_NUMBER` in the host's variables (until then Yape/Plin isn't offered). `/admin/slabs` lists whatever is still missing.
5. **Set up email.** Password resets are not emailed, and the FAQ promises that winners are announced by email, which nothing does yet.

See also [Not done yet](#not-done-yet).

## Run it

```bash
npm install
cp .env.example .env     # add Culqi keys when you have them
npm run dev              # http://localhost:3000
```

On first start it creates `data/pullclub.db` (SQLite), with no raffles. Add them from the admin area.

## Admin

Go to `/admin` to create, edit, publish, unpublish, draw and delete raffles, and upload prize images.

Access is limited to the emails in the `ADMIN_EMAILS` environment variable (comma-separated). Register a normal account with that email, set the variable (in `.env` locally, or in your host's variables), and an **Admin** link appears in the header.

- **Save as draft** keeps a raffle hidden; **Publish** puts it on the site.
- Live raffles are drawn automatically once their draw date passes (the next time anyone loads the raffles), or right away with **Draw winner now**. Every member whose paid period is still running has one chance, and one is picked at random. The members who took part are saved with the raffle.
- Uploaded images are stored in an `uploads` folder next to the database, so on Railway they live on the volume too.
- Draft and live raffles can be deleted; drawn raffles can't be edited or deleted.

## Store

Manage slabs at `/admin/slabs` and orders at `/admin/orders`.

- Each slab is one physical card, identified by its PSA certificate number. The grade is always 10, so there is no field for it.
- **Adding several at once:** `/admin/slabs/import` takes a `listings.json` and its photos, shows a preview, and saves them as drafts or puts them on sale. The `qolqa-slab-listings` Claude skill makes that file from slab photos; the format is read in `src/lib/slab-import.ts`.
- Placing an order reserves the slab: 20 minutes for card payments, 24 hours for Yape/Plin. Unpaid orders are canceled after that and the slab goes back on sale the next time anyone loads the store.
- **Member discount:** active members pay 5% less for the slab (not for shipping), rounded down to whole soles. It is applied when the order is placed. Change it in `src/lib/plan.ts`.
- **Card:** a successful charge marks the order paid and the slab sold.
- **Yape/Plin:** the customer gets a WhatsApp link with the order already written out. Once the money arrives, press **Confirmar pago** on the order.
- **Verificando pago** means a card charge was sent but its result never came back. Look for the order code in the Culqi panel, then confirm or cancel the order.
- Canceling a paid order does not refund it. Refund it yourself in Culqi, Yape or Plin; the slab goes back to draft.

## Useful commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run build` then `npm start` | Production build and server |
| `npm run typecheck` | TypeScript check |
| `npm run grant -- you@example.com 30` | Give an account a membership for that many days without paying (testing, comps) |
| `npm run draw` | Draw every live raffle whose draw date has passed (the site also does this automatically) |
| `npm run draw -- <raffleId>` | Draw one raffle right now |
| `npm run remove-samples` | List the old sample raffles in the database; add `-- --yes` to delete them |

## Where things are

```
src/
  routes/                 one file per page (file-based routing)
    index.tsx             home (hero, live raffles, store, membership, winners, FAQ, contact)
    raffles/index.tsx     /raffles
    raffles/$raffleId.tsx /raffles/:id, with the "you're in" panel
    membership.tsx        the plan + Culqi checkout
    store/                /store and /store/:id (PSA 10 slabs)
    winners.tsx, rules.tsx
    login / register / forgot-password / reset-password
    _authed.tsx           guard: pages under _authed/ need a signed-in user
    _authed/dashboard.tsx "My account"
    _authed/checkout/     buy a slab
    _authed/orders/       the customer's store orders, and paying for them
    admin.tsx, admin/      admin area (raffles, slabs, orders)
    uploads/$file.ts      serves uploaded prize images
  components/             header, footer, raffle card, countdown, etc.
  lib/plan.ts             the single plan: regular and discounted price — edit it here
  lib/store.ts            shipping fees and reservation times — edit them here
  lib/utils.ts            formatSoles() and class-name helper
  lib/culqi.ts            opens Culqi Checkout in the browser
  server/functions.ts     backend logic for members (server functions)
  server/admin-functions.ts  backend logic for the admin area
  server/store-functions.ts, admin-store-functions.ts  backend logic for the store
  server/orders.server.ts order life cycle: reserve, pay, expire, cancel
  server/draw.server.ts   winner draws
  server/db.server.ts     SQLite schema
  server/auth.server.ts   password hashing + session cookies
  server/culqi.server.ts  charges the card token with your secret key
  styles.css              theme colours, fonts, gold/foil effects
scripts/                  draw + grant CLI tools
```

## Not done yet

- **Monthly renewals.** Each payment covers 30 days and nothing charges the next month automatically: members renew from the membership page, and a membership that runs out stops entering raffles. Culqi has a Subscriptions API for charging saved cards.
- **Emails.** Nothing is emailed. Password-reset links are printed to the server log, and winners are only shown on the site. New store orders aren't announced either: check `/admin/orders`. For resets, plug a provider into `requestPasswordReset` in `src/server/functions.ts`.
- **Week number.** Raffles don't store which week of the cycle they belong to, so the site can't show "Semana 2 de 4". If all four are live at once, the hero always shows the most valuable one, not this week's.
- **Tests.** There are no automated tests; `npm run typecheck` and `npm run build` are the only checks.
- Google sign-in and 2FA from Base44's login screens weren't carried over.
- SQLite needs a host with a persistent disk (Fly.io, Railway, a VPS). For serverless hosting, move to Postgres.

## Workflow

Branch from `main` with a descriptive English name (`feature/…`, `fix/…`, `docs/…`), open the PR against `main`, and delete the branch once the PR is closed. `develop` is no longer used and is behind `main`.
