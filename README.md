# KOLOMKOTHA (কলমকথা)

Bilingual (Bengali / English) author portfolio and eBook store.
Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · MongoDB (Mongoose; also stores book files and images) · Firebase Authentication (sign-in only).

## What is built

- **Public site:** home, books catalogue (search, filters, sort), book pages, author profile, categories, journal, contact, newsletter, SEO, sitemap. Bengali is the default; `/bn` and `/en`.
- **Accounts:** register / sign in (email + Google), email verification, password reset, profile, wishlist, library.
- **Manual orders:** a reader orders a book, pays by bKash / Nagad / bank by hand, submits the transaction ID, and the admin confirms it; the book then unlocks. (No automatic payment gateway.)
- **EPUB reader:** contents, font size / family / line spacing / margins, light / dark / sepia, bookmarks, highlights, remembers the reading position. Free samples need no login.
- **Admin (`/admin`):** dashboard, orders (confirm / cancel / refund / CSV), books (cover images up to 3 MB and EPUBs up to 30 MB, stored in MongoDB), categories, journal, author profile, customers (suspend, grant / revoke access), reviews moderation, messages, subscribers (CSV), settings, activity log.
- **Security:** EPUB files are only served through an owner-only route (admin uploads are re-validated on the server); admin-only actions are checked on the server; CSRF / open-redirect / rate-limit / anti-spam protections.

## Quick start

```bash
npm install
cp .env.example .env.local     # Windows: copy .env.example .env.local
# fill in .env.local (see docs/SETUP.md)
npm run dev                    # http://localhost:3000
```

**Full MongoDB + Firebase guide: [docs/SETUP.md](docs/SETUP.md).**

Without any keys the site still runs and shows friendly empty states.
To preview with placeholder content in development only: set `USE_SAMPLE_DATA=true` in `.env.local`
(and optionally `DEV_FAKE_USER=customer` or `admin` to look at the signed-in screens). Both are ignored in production.
`npm run seed` / `npm run seed:clear` add / remove clearly-labelled placeholder content in the real database.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | development server |
| `npm run build` / `npm start` | production build and server |
| `npm run lint` / `npm run typecheck` | code checks |
| `npm test` | unit tests (+ integration tests when `TEST_MONGODB_URI` is set) |
| `npm run seed` / `seed:clear` | add / remove placeholder content |

Integration tests (need a throw-away database, never production):
`TEST_MONGODB_URI=mongodb://127.0.0.1:27017/kk_test MONGODB_URI=$TEST_MONGODB_URI NODE_OPTIONS=--conditions=react-server npm run test:integration`

## Project layout

```
src/app/[lang]/…      public pages, account, library, reader
src/app/admin/…       admin area (English UI, own layout)
src/app/api/…         session, health, EPUB / sample / download routes
src/app/actions/…     server actions (orders, reviews, profile, reader data)
src/components/…      UI components
src/models/…          Mongoose models      src/services/…   data access (returns plain DTOs)
src/lib/…             auth, firebase, storage, validation, rate limiting
src/i18n/messages/    bn.json and en.json (all interface text)
docs/SETUP.md         step-by-step MongoDB + Firebase setup and live-test checklist
```

## Changing text

All interface text is in `src/i18n/messages/bn.json` and `en.json` (keep both files in the same shape).
Books, author profile, journal and settings are edited in `/admin`, not in code.

## Not included (by design, for now)

Automatic payment gateway, shopping cart, coupons, and order emails. They can be added later.

## Before pushing to Git

`.env.local` is ignored by Git. Never commit keys, the Firebase service-account JSON, or database passwords.
