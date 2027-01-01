# Qolqa TCG

Membership club for Pokémon and One Piece card collectors in Peru. Members pay one monthly subscription and are automatically entered in every live raffle. It also has a store selling PSA 10 slabs. Current status, launch to-dos and the file map are in `README.md`; update its "Where we are" section when a change makes it out of date.

## Commands

- `npm run dev`: dev server on port 3000
- `npm run typecheck` and `npm run build`: run both before opening a PR; there are no automated tests or linter
- `npm run grant -- <email> [days]`: give an account a membership without paying
- `npm run draw [-- <raffleId>]`: draw due raffles, or one right now

Needs Node 22 (uses the built-in `node:sqlite`). To test without touching local data, set `DATABASE_PATH` to a throwaway file.

## Git workflow

- Branch from the latest `main`, with an English name that describes the work (`feature/…`, `fix/…`, `docs/…`).
- PRs target `main`, not `develop` (no longer used).
- Branches are deleted once their PR is closed. Start new work on a new branch.

## Product rules

- **One plan, no points, no tickets, no tiers.** Don't bring these back in code or copy. Price, discount and period live in `src/lib/plan.ts`; never hard-code them.
- **Who is in a raffle:** anyone whose `current_period_end` is in the future, including members who canceled. Don't check `status` for this; use `isMembershipActive()` or `activeMembers()`.
- **Equal odds:** each member counts once per raffle.
- While a raffle is live, `entries_count` is computed from active members. At the draw, the participants are saved to `entries` and the count is fixed.
- **Never expose how many members there are** outside `/admin`. Public server functions must not send `entries_count` or `draw_note` ("Participante #5 de 24") to the browser, even if the page doesn't show them.
- The hero shows the live raffle with the highest `retail_value` (`pickFeaturedRaffle`).
- **Store: PSA 10 slabs only.** The grade is fixed, never a field. Each slab is one physical item with a unique cert number. Any signed-in account can buy; no membership needed.
- **Member discount:** active members (same rule as raffles) pay `memberPrice()` for slabs, not for shipping. The percentage is `PLAN.storeDiscountPercent`. `createOrder` applies it on the server, and the order's `price_pen` is the discounted price.
- Shipping fees and reservation times live in `src/lib/store.ts`. A `null` fee means that option isn't offered. The WhatsApp number comes from `WHATSAPP_NUMBER`.
- Nothing renews automatically. Paying early adds 30 days to the current period.

## Conventions

- Brand: Qolqa TCG (formerly Locura TCG, before that Pull Club). "Qolqa" is Quechua for vault. Palette on a dark background: Oro Antiguo `#BBA57B`, Marfil `#EEE8D8`, Piedra Andina `#818176`. The logo is drawn in `src/components/Logo.tsx`.
- The database file `pullclub.db` and the `pc_session` cookie keep their old names on purpose: renaming them would lose data or sign everyone out.
- Site text and user-facing errors are in Peruvian Spanish (informal "tú"). Code, comments, commits, PRs and docs are in English.
- Money is in soles: use `formatSoles()` from `src/lib/utils.ts`. Culqi amounts are in céntimos (soles × 100).
- Show dates in Lima time (`timeZone: 'America/Lima'`); store them as ISO UTC strings.
- Style with the Tailwind theme colours (`primary`, `stone`, `gold`, `card`…) and the helper classes in `src/styles.css` (`serial`, `text-gilded`, `glow-gold`).

## Architecture notes

- TanStack Start + React + Tailwind 3, SQLite, deployed on Railway (`railway.json`; its health check loads `/rules`).
- `*.server.ts` files are server-only. The client calls the server functions in `src/server/functions.ts` and `src/server/admin-functions.ts`; each one must check `requireUser()` or `requireAdmin()` itself.
- `src/routeTree.gen.ts` is generated. Don't edit it.
- Draw logic exists twice: `src/server/draw.server.ts` and `scripts/draw.mjs`. Change both together.
- Change order or slab status only through `src/server/orders.server.ts`: it keeps both in step inside a transaction. An order is `processing` while its card is charged and stays there if the result is unknown; never release or re-charge it automatically.
- Expired store reservations are released on the next store read (`releaseExpiredOrders`).
- There is no scheduler: due raffles are drawn the next time someone loads raffle data (`drawDueRaffles`).
- There is no migration system. The schema uses `CREATE TABLE IF NOT EXISTS`, so editing it does not change existing databases.
- Columns left from the old points model (`entry_cost_points`, `monthly_points`, `points_spent`, `tickets`…) are unused, but older databases still require values for some of them. Keep writing the placeholder values in inserts.
