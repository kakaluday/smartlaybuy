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

Copy from `.env.hostinger.example` if present, and fill in real values. **Never paste secret values into git, chat, or tickets.**

Required production keys:

| Variable | Notes |
|----------|--------|
| `DATABASE_URL` | Use host **`localhost`** on Hostinger (not `srv….hstgr.io`) |
| `NEXT_PUBLIC_APP_URL` | **`https://www.smartlaybuy.com`** (canonical www origin, no trailing slash) |
| `AIRWALLEX_CLIENT_ID` / `AIRWALLEX_API_KEY` | From Airwallex → Developer → API keys |
| `AIRWALLEX_ENV` | `prod` |
| `AIRWALLEX_WEBHOOK_SECRET` | After you create/update the webhook (step 5). Webhooks fail closed if this is unset. |
| `CRON_SECRET` | Long random string. Cron must send `Authorization: Bearer <CRON_SECRET>` — query-string secrets are rejected. |
| `NEXTAUTH_SECRET` | Long random string |
| `NEXTAUTH_URL` | Same as `NEXT_PUBLIC_APP_URL` (`https://www.smartlaybuy.com`) |
| `RESEND_API_KEY` | Resend API key for agreement, order, and merchant emails |
| `EMAIL_FROM` | Verified Resend from-address, e.g. `Smart Laybuy <noreply@your-domain>` (`RESEND_FROM` is accepted as a fallback) |
| `ORDER_NOTIFICATION_EMAIL` | **`contact@newgenweb.tech`** unless you intentionally override it |
| `SUPPLIER_STREET_ADDRESS` | Optional override for the supplier street address. Defaults to `1 Hobson Street, Auckland CBD, 1010`. |
| `ADMIN_EMAILS` | Optional comma-separated admin allowlist for `/admin/applications`. Defaults to `contact@newgenweb.tech`. |

## 4. Build & start

In the Node.js panel, run **Install / Build / Restart** (or SSH):

```bash
npm install
npm run build
npm run start -- -p $PORT
```

This release adds `LaybuyApplication` plus nullable `CustomerAgreement.termsVersion` / `ipAddress` / `userAgent`. After Eben approves the migration, run on the Hostinger app (do not run against production until that approval):

```bash
npx prisma db push
```

Repeatable SQL is also in `prisma/sql/laybuy-application.sql` if you prefer to apply the table by hand.

## 5. After the site is live

**Canonical production URL:** `https://www.smartlaybuy.com`

1. Airwallex webhook **Smart Laybuy production** should point to:  
   `https://www.smartlaybuy.com/api/airwallex/webhook`  
   Events: `payment_intent.succeeded`, `payment_consent.created`, `payment_consent.verified`  
   If the dashboard still lists the bare domain `https://smartlaybuy.com/api/airwallex/webhook`, update it to the www URL.  
   `AIRWALLEX_WEBHOOK_SECRET` must stay set in hPanel; restart after rotating.
2. Hostinger cron **daily 09:00 UTC** → `POST https://www.smartlaybuy.com/api/cron/weekly-charges` with header `Authorization: Bearer <CRON_SECRET>` only.

To reconfigure the webhook URL, see `HANDOFF.md` and `scripts/setup-airwallex-webhook.mjs` (dashboard only — API keys may lack webhook scope). The script defaults to `NEXT_PUBLIC_APP_URL` or `https://www.smartlaybuy.com`.

## Important

- This is a **Node.js** app, not WordPress/static files in `public_html` alone.
- Product images still load from Wix CDN until you migrate media.
- Never commit or zip real API keys into a shared folder.
