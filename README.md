# Smart Laybuy

Full rebuild of [smartlaybuy.com](https://smartlaybuy.com/) — Next.js storefront with Smartlaybuy and **Airwallex** payments (no Stripe).

## Stack

- Next.js (App Router) + TypeScript + Tailwind
- Prisma + **Hostinger MySQL** (SQLite optional for offline local work)
- Airwallex Hosted Payment Page + webhooks + weekly cron (live on smartlaybuy.com)
- GitHub → Hostinger Node.js deploy

**Continuing on another computer?** Read **[HANDOFF.md](./HANDOFF.md)** first (clone, copy `.env`, production status).

## Setup

```bash
npm install
cp .env.example .env
npm run db:push
npm run db:seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Catalog export

Product catalog was exported from the live site into `data/catalog.json` (665 products). To refresh:

```bash
npm run export:catalog
```

(Images still point at Wix CDN until the media migration phase.)

## Scripts

| Script | Purpose |
|--------|---------|
| `npm run dev` | Local server |
| `npm run build` / `npm start` | Production (Hostinger) |
| `npm run db:push` | Apply Prisma schema |
| `npm run db:seed` | Seed products from `data/catalog.json` |
| `npm run export:catalog` | Re-export catalog from live site |

## Deploy (Hostinger)

1. Push this repo to GitHub (private is fine on Free).
2. Hostinger → Node.js Web App → Import GitHub repo.
3. Build: `npm ci` → `npm run build` → start: `npm run start -- -p $PORT`
4. Set env vars in hPanel (`DATABASE_URL` MySQL, Airwallex keys, `NEXTAUTH_*`).

## Theme

**Signal** — warm stone paper, charcoal ink, cobalt primary, Fraunces + Geist. Deliberately different from the old mint template.
