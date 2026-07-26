# Hostinger upload (Smart Laybuy)

This ZIP is the full Next.js app source. Upload it to a **Hostinger Node.js** web app (not plain static HTML hosting).

## 1. Create Node.js app in hPanel

1. Hostinger → **Websites** → your site → **Node.js** (or **Advanced → Node.js**).
2. Node version: **20** (or newer).
3. Application root: folder where you extract this ZIP (often `/` or `/smartlaybuy`).
4. **Build command:** `npm install && npm run build`
5. **Start command:** `npm run start -- -p $PORT`  
   (If `$PORT` is not set by Hostinger, use the port shown in the Node.js panel.)

## 2. Upload files

1. Open **File Manager** (or use FTP) for the Node.js app directory.
2. Upload `smartlaybuy-hostinger.zip` and extract it so `package.json` is in the app root.
3. Do **not** upload your local `.env` with secrets via chat/email — set env vars in hPanel (step 3).

## 3. Environment variables (hPanel → Node.js → Environment)

Copy from `.env.hostinger.example` and fill in real values:

| Variable | Notes |
|----------|--------|
| `DATABASE_URL` | Use host **`localhost`** on Hostinger (not `srv….hstgr.io`) |
| `NEXT_PUBLIC_APP_URL` | `https://smartlaybuy.com` (or your real domain, no trailing slash) |
| `AIRWALLEX_CLIENT_ID` / `AIRWALLEX_API_KEY` | From Airwallex → Developer → API keys |
| `AIRWALLEX_ENV` | `prod` |
| `AIRWALLEX_WEBHOOK_SECRET` | After you create the webhook (step 5) |
| `CRON_SECRET` | Long random string (same one you use in the weekly cron URL) |
| `NEXTAUTH_SECRET` | Long random string |
| `NEXTAUTH_URL` | Same as `NEXT_PUBLIC_APP_URL` |

## 4. Build & start

In the Node.js panel, run **Install / Build / Restart** (or SSH):

```bash
npm install
npm run build
npm run start -- -p $PORT
```

Database schema is already on your MySQL from local `prisma db push`. If tables are missing on the server:

```bash
npx prisma db push
```

## 5. After the site is live

**Already configured (2026-07-27):**

1. Airwallex webhook **Smart Laybuy production** →  
   `https://smartlaybuy.com/api/airwallex/webhook`  
   Events: `payment_intent.succeeded`, `payment_consent.created`, `payment_consent.verified`, `transfer.new`  
   `AIRWALLEX_WEBHOOK_SECRET` is set in hPanel; restart after rotating.
2. Hostinger cron **daily 09:00** → weekly-charges endpoint with `CRON_SECRET`.

To reconfigure, see `HANDOFF.md` and `scripts/setup-airwallex-webhook.mjs` (dashboard only — API keys may lack webhook scope).

## Important

- This is a **Node.js** app, not WordPress/static files in `public_html` alone.
- Product images still load from Wix CDN until you migrate media.
- Never commit or zip real API keys into a shared folder.
