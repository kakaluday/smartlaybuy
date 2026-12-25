# Handoff — continue Smart Laybuy on another computer

Last updated: **2026-12-24** (NZDT / `Pacific/Auckland`). Use this after cloning the repo on a new machine with the same GitHub / Hostinger / Airwallex logins.

`master` at `5e907ffa` (PR #11) is live on [https://www.smartlaybuy.com](https://www.smartlaybuy.com). Merging to `master` auto-deploys to Hostinger. Eben reviews and approves merges explicitly.

## 1. Clone and run locally

```bash
git clone https://github.com/kakaluday/smartlaybuy.git
cd smartlaybuy
npm install
# Copy .env — see section 2 (.env is gitignored; there is no committed .env.example)
npm run dev -- -p 3001
```

Open [http://localhost:3001](http://localhost:3001). The app uses **Hostinger MySQL** remotely from your PC (`srv1410.hstgr.io` in `DATABASE_URL`).

## 2. Copy your local `.env` (required)

`.env` is **not in Git** (secrets). Copy it from this computer to the new one (USB, password manager, encrypted note, etc.).

If you only have Hostinger access, recreate `.env` from **hPanel → smartlaybuy.com → Node.js → Environment variables**.

Variables you need locally:

| Variable | Where to get it |
|----------|-----------------|
| `DATABASE_URL` | Remote: `mysql://u600421542_Smarylaybuy:…@srv1410.hstgr.io:3306/u600421542_Smartlaybuy` (password in Hostinger / your notes) |
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3001` for local dev; production **`https://www.smartlaybuy.com`** |
| `AIRWALLEX_CLIENT_ID` / `AIRWALLEX_API_KEY` | Airwallex → Developer → API keys (prod). After 28 Dec 2026, Scoped keys each have their own Client ID |
| `AIRWALLEX_ENV` | `prod` |
| `AIRWALLEX_WEBHOOK_SECRET` | Airwallex → Developer → Webhooks → Smart Laybuy production (starts with `whsec_`) |
| `CRON_SECRET` | Same value as on Hostinger (`Authorization: Bearer` only for `/api/cron/weekly-charges`) |
| `RESEND_API_KEY` / `EMAIL_FROM` | Resend key and verified from-address (`RESEND_FROM` is a fallback). Production from-address: `Smart Laybuy <contracts@smartlaybuy.com>` |
| `ORDER_NOTIFICATION_EMAIL` | Merchant inbox, default `contact@newgenweb.tech` |
| `NEXTAUTH_SECRET` / `NEXTAUTH_URL` | Local URL for dev; prod URL on Hostinger (`https://www.smartlaybuy.com`) |
| `AIRWALLEX_PAY_LINK_*` | Optional legacy links; cart checkout does not use these |

**Do not commit `.env` or paste secrets into GitHub.**

## 3. Production status (live as of 24 Dec 2026 NZDT)

| Item | Status |
|------|--------|
| Site | [https://www.smartlaybuy.com](https://www.smartlaybuy.com) — **200 OK** (canonical www) |
| Shop / DB | **1,339** products (`data/catalog.json` length 1339; live audit 23 Dec 2026, `$149.10`–`$5,998.20`) |
| Product photos | Served locally from `public/products` as `.webp` (`scripts/sync-product-images.mjs`). DB retains original URLs |
| Hostinger account | `u600421542`, server `srv1410`, app path `~/domains/smartlaybuy.com/nodejs/` |
| Node | v20, `UV_THREADPOOL_SIZE=1`, `NODE_OPTIONS=--max-old-space-size=384` |
| Next.js | **16.5.3** (PR #9); `npm audit` 0 vulnerabilities at that upgrade |
| Deploy | GitHub → Hostinger auto-deploy from `master` is **active**. Manual ZIP upload is fallback only (`node scripts/make-hostinger-zip.mjs`) |
| Canonical URLs | Hostinger `NEXT_PUBLIC_APP_URL` and `NEXTAUTH_URL` = `https://www.smartlaybuy.com` |
| Airwallex webhook | `Smart Laybuy production` → `https://www.smartlaybuy.com/api/airwallex/webhook` (version `2021-02-28`, 4 events; secret set on Hostinger) |
| Weekly cron | Hostinger cron `0 9 * * *` UTC (10:00 PM NZDT) → `POST /api/cron/weekly-charges` with `Authorization: Bearer` only. Bare-domain POSTs are proxied by the Cloudflare Worker |
| Email | Resend domain `smartlaybuy.com` verified (`ap-northeast-1`, sending enabled). Hostinger has `RESEND_API_KEY` (masked), `ORDER_NOTIFICATION_EMAIL=contact@newgenweb.tech`, `EMAIL_FROM=Smart Laybuy <contracts@smartlaybuy.com>` |

See `HOSTINGER-UPLOAD.md` for deploy and env var notes.

### 3.1 Recent merged PRs (live on `master` / www)

- **PR #9** (`4d816dd0`, 23 Dec 2026): Next.js 16.5.3 upgrade (0 npm vulnerabilities) and HTTP security headers.
- **PR #10** (`22cb36ac`, 23 Dec 2026): Stopped creating duplicate unconfirmed `…-W2` PaymentIntents, added idempotent order emails, defaulted production URLs to `https://www.smartlaybuy.com`, and hardened cron, auth, and checkout sync.
- **PR #11** (`5e907ffa`, merged 24 Dec 2026 ~12:04 AM NZDT, live verified 12:13 AM NZDT): Removed inaccurate “delivered after 10 prompt weekly payments” wording across 14 storefront, metadata, checkout, footer, and chatbot files. Terms 6.1/6.2 (`pay in full before delivery`), contract default (`Ships when paid in full`), and `docs/MARKETPLACE-AUTO-REPLIES.md` were left unchanged. All 12 checked live pages returned HTTP `200` with `cf-cache-status: DYNAMIC` and 0 matches for the old 10-payment wording.

### 3.2 Cloudflare and SSL (configured 23 Dec 2026)

- Zone `smartlaybuy.com` (`fbf9933d3526d1b151347962977f9dea`, Free plan, active). Nameservers `lindsey.ns.cloudflare.com` and `noah.ns.cloudflare.com`. Origin IPv4 `153.92.9.223`.
- SSL **Full (strict)**, Always Use HTTPS on, Min TLS 1.2, TLS 1.3 on, Bot Fight Mode off. Hostinger CDN disabled (`0 of 11`).
- 301 redirect rule apex → `https://www.smartlaybuy.com` (excluding webhook and cron paths).
- WAF skip rule for `POST /api/airwallex/webhook`.
- Worker `smartlaybuy-apex-api-proxy` forwards bare-domain `POST /api/airwallex/webhook` and `POST /api/cron/weekly-charges` to `www.smartlaybuy.com`.

### 3.3 Airwallex (`SMART LAYBY LIMITED`, `acct_b7UZK8e4NTqF4nKs4Qrz1A`, `prod`)

- Webhook URL is `https://www.smartlaybuy.com/api/airwallex/webhook`.
- All 66 orphan `…-W2` `REQUIRES_PAYMENT_METHOD` PaymentIntents were cancelled on 23 Dec 2026. **0** open `…-W2` remain. 44 other open `REQUIRES_PAYMENT_METHOD` rows and 4 `SUCCEEDED` intents were left untouched.
- Wallet balance as of 23 Dec 2026 ~11:25 PM NZDT: `$124.86 NZD` available, `$10.00 NZD` reserved, `$0.00` pending. No payout beneficiary configured; balance is intentionally held in the wallet for now.
- Live checkout dynamically POSTs `/api/checkout/recurring`. It does **not** use static `AIRWALLEX_PAY_LINK_*` links. All 7 SmartLaybuy Airwallex payment links are inactive/expired (26 Oct 2026 NZDT).
- **28 Dec 2026:** Airwallex auto-migrates Admin API keys to Scoped API keys and drops the Transfers scope (low risk for SmartLaybuy checkout). New scoped keys each have their own Client ID.

## 4. Checkout flow (what we tested)

End-to-end path for laybuy orders:

1. `/shop` → product → **Add now** → `/cart`
2. Name + email + weekly tier ($20 / $50 / $80 / $100)
3. **Start recurring** → `POST /api/checkout/recurring` → Airwallex HPP (Payment Intent + installment consent)
4. Webhook `payment_intent.succeeded` + consent events → `applySucceededPaymentIntent` in `src/lib/billing.ts`
5. Success: `/cart/success?order=SLB-…`

`$15` NZ-wide shipping is advertised on the storefront and is **not** currently added to `/api/checkout/recurring` charge totals.

**Open test order (keep as reference):**

- Order: `SLB-MS1RVA7I`
- Product: Ryze Wave Smart Watch MP3 — $223.60, $20/wk
- Intent: `int_sgpdtwbtzhkr5a5igt7`
- If still `pending_payment` in DB, complete or ignore on Airwallex checkout

Verify in DB:

```bash
npx prisma studio
# or query LaybuyContract where orderNumber = 'SLB-MS1RVA7I'
```

After a successful payment, expect `status = active`, `paidCents = 2000`, `nextChargeAt` ~7 days out.

## 5. Useful commands

```bash
# Live health
curl -s -o /dev/null -w "home:%{http_code}\n" https://www.smartlaybuy.com/

# Cron (use real CRON_SECRET from .env). Query-string secrets are rejected.
curl -s -X POST https://www.smartlaybuy.com/api/cron/weekly-charges \
  -H "Authorization: Bearer YOUR_CRON_SECRET"

# Manual payment sync if webhook delayed
curl -s -X POST https://www.smartlaybuy.com/api/checkout/sync \
  -H "Content-Type: application/json" \
  -d '{"orderNumber":"SLB-XXXXX"}'

# Fallback Hostinger ZIP (auto-deploy from master is the normal path)
node scripts/make-hostinger-zip.mjs
```

## 6. Key files

| Area | Path |
|------|------|
| Cart checkout UI | `src/components/CheckoutClient.tsx` |
| Create contract + intent | `src/app/api/checkout/recurring/route.ts` |
| Webhook | `src/app/api/airwallex/webhook/route.ts` |
| Billing / MIT | `src/lib/billing.ts`, `src/lib/airwallex.ts` |
| Weekly cron | `src/app/api/cron/weekly-charges/route.ts` |
| Canonical app URL | `src/lib/app-url.ts` |
| Catalog | `data/catalog.json` |
| Local product images | `public/products/*.webp`, `scripts/sync-product-images.mjs` |
| Schema | `prisma/schema.prisma` |

## 7. Cursor / AI context

Past agent work for this project is in Cursor chat history on **this machine**. On the new computer, open the same GitHub repo and point the agent at **`HANDOFF.md`** plus your goal (e.g. “watch the 24 Dec cron for duplicate `…-W2` intents” or “align storefront delivery copy with Terms 6.1/6.2”).

## 8. Not done yet (optional next steps)

These earlier items are **done** (do not re-open unless production drifts):

- Confirm production has `RESEND_API_KEY`, `EMAIL_FROM`, and `ORDER_NOTIFICATION_EMAIL=contact@newgenweb.tech`
- Point the Airwallex webhook at `https://www.smartlaybuy.com/api/airwallex/webhook`
- Cancel leftover `…-W2` PaymentIntents
- Migrate deploy from ZIP upload to GitHub → Hostinger auto-deploy

Remaining / optional:

- Watch the daily cron run on **Thu 24 Dec 2026 at 10:00 PM NZDT** to confirm 0 new duplicate `…-W2` intents for `SLB-MUATGFW9` / `SLB-MVS27XZ9`
- Confirm API key scopes after the **28 Dec 2026** Airwallex Admin → Scoped migration
- Decide whether customer-facing storefront/FAQ copy (currently silent on delivery timing after PR #11) and `docs/MARKETPLACE-AUTO-REPLIES.md` should stay as-is or explicitly match Terms 6.1/6.2 (`pay in full before delivery` / `Ships when paid in full`)
- `$15` NZ-wide shipping is not currently added to `/api/checkout/recurring` charge totals
- 94 duplicate product names (193 items), 3 with conflicting prices: `Apple Watch Ultra 3 49mm GPS + Cellular Medium Black Titanium`, `Oppo Reno 13 5G`, `Samsung Tab S10 Lite Wi-Fi Grey 128GB`
- `/sitemap.xml`, `/api/products`, and `/api/health` currently return `404`
- `/account` placeholder UI
- Legacy unused `data/payment-links.json`, `WeeklyPayButtons.tsx`, and `AIRWALLEX_PAY_LINK_*` env vars
- Optional cleanup: unused old Resend `Onboarding` key (created 22 Jul 2026, last used 2 Sep 2026)
- Optional post-PR #10 unpaid E2E checkout redirect smoke test
- Pause/resume older paused contracts: fix the saved consent/payment method, clear `lastChargeError`, and set `nextChargeAt`
- Open test order `SLB-MS1RVA7I` (see section 4)
