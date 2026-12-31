# Smart Laybuy

Full rebuild of [smartlaybuy.com](https://www.smartlaybuy.com/) — Next.js storefront with Smartlaybuy and **Airwallex** payments (no Stripe). Canonical production URL: **https://www.smartlaybuy.com**.

## Stack

- Next.js 16.5.3 (App Router) + TypeScript + Tailwind
- Prisma + **Hostinger MySQL** (SQLite optional for offline local work)
- Airwallex Hosted Payment Page + webhooks + weekly cron (live on www.smartlaybuy.com)
- GitHub → Hostinger Node.js auto-deploy from `master`

**Continuing on another computer?** Read **[HANDOFF.md](./HANDOFF.md)** first (clone, copy `.env`, production status as of 24 Dec 2026 NZDT).

## Setup

```bash
npm install
# Copy .env from the previous machine or recreate it from Hostinger hPanel
# (see HANDOFF.md section 2). `.env` is gitignored.
npm run db:push
npm run db:seed
npm run dev -- -p 3001
```

Open [http://localhost:3001](http://localhost:3001). Set local `NEXT_PUBLIC_APP_URL` and `NEXTAUTH_URL` to that origin. Production uses `https://www.smartlaybuy.com`.

### Catalog export

Product catalog lives in `data/catalog.json` (**1,339** products, `$149.10`–`$5,998.20`). To refresh:

```bash
npm run export:catalog
```

Product photos are served locally from `public/products` as `.webp` files via `scripts/sync-product-images.mjs`. The database retains the original image URLs; do not rewrite them in production.

```bash
npm run images:sync
```

## Scripts

| Script | Purpose |
|--------|---------|
| `npm run dev` | Local server |
| `npm run build` / `npm start` | Production (Hostinger) |
| `npm run db:push` | Apply Prisma schema |
| `npm run db:seed` | Seed products from `data/catalog.json` |
| `npm run export:catalog` | Re-export catalog from live site |
| `npm run images:sync` | Download/optimise product photos into `public/products` |

## Deploy (Hostinger)

1. Push or merge to `master` on GitHub. Hostinger auto-deploys from `master`. **Do not merge until Eben reviews and approves** — merge deploys live.
2. Manual ZIP upload (`node scripts/make-hostinger-zip.mjs`) is fallback only. See `HOSTINGER-UPLOAD.md`.
3. Build: `npm ci` → `npm run build` → start: `npm run start -- -p $PORT`
4. Set env vars in hPanel (`DATABASE_URL` MySQL on `localhost` in prod, Airwallex keys, `NEXTAUTH_*`, `NEXT_PUBLIC_APP_URL=https://www.smartlaybuy.com`, Resend keys). Never commit secrets.

## Theme

**Signal** — warm stone paper, charcoal ink, cobalt primary, Fraunces + Geist. Deliberately different from the old mint template.
