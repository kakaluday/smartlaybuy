# Handoff — continue Smart Laybuy on another computer

Last updated: **2026-07-27** (NZ). Use this after cloning the repo on a new machine with the same GitHub / Hostinger / Airwallex logins.

## 1. Clone and run locally

```bash
git clone https://github.com/kakaluday/smartlaybuy.git
cd smartlaybuy
npm install
cp .env.example .env
# Edit .env — see section 2
npm run dev -- -p 3001
```

Open [http://localhost:3001](http://localhost:3001). The app uses **Hostinger MySQL** remotely from your PC (`srv1410.hstgr.io` in `DATABASE_URL`).

## 2. Copy your local `.env` (required)

`.env` is **not in Git** (secrets). Copy it from this computer to the new one (USB, password manager, encrypted note, etc.).

If you only have Hostinger access, recreate `.env` from **hPanel → smartlaybuy.com → Node.js → Environment variables** plus `.env.example`.

Variables you need locally:

| Variable | Where to get it |
|----------|-----------------|
| `DATABASE_URL` | Remote: `mysql://u600421542_Smarylaybuy:…@srv1410.hstgr.io:3306/u600421542_Smartlaybuy` (password in Hostinger / your notes) |
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3001` for local dev |
| `AIRWALLEX_CLIENT_ID` / `AIRWALLEX_API_KEY` | Airwallex → Developer → API keys (prod) |
| `AIRWALLEX_ENV` | `prod` |
| `AIRWALLEX_WEBHOOK_SECRET` | Airwallex → Developer → Webhooks → Smart Laybuy production (starts with `whsec_`) |
| `CRON_SECRET` | Same value as on Hostinger (Bearer for `/api/cron/weekly-charges`) |
| `NEXTAUTH_SECRET` / `NEXTAUTH_URL` | Local URL for dev; prod URL on Hostinger |
| `AIRWALLEX_PAY_LINK_*` | Optional legacy links; cart checkout does not use these |

**Do not commit `.env` or paste secrets into GitHub.**

## 3. Production status (already live)

| Item | Status |
|------|--------|
| Site | [https://smartlaybuy.com](https://smartlaybuy.com) — **200 OK** |
| Shop / DB | ~1349 products on Hostinger MySQL |
| Hostinger account | `u600421542`, server `srv1410`, app path `~/domains/smartlaybuy.com/nodejs/` |
| Node | v20, `UV_THREADPOOL_SIZE=1`, `NODE_OPTIONS=--max-old-space-size=384` |
| Airwallex webhook | `Smart Laybuy production` → `/api/airwallex/webhook` (secret set on Hostinger) |
| Weekly cron | Hostinger cron `0 9 * * *` → `POST /api/cron/weekly-charges` with Bearer token |
| Deploy ZIP (manual) | `C:\Users\vaing\Projects\smartlaybuy-hostinger.zip` on **this PC only** — regenerate with `node scripts/make-hostinger-zip.mjs` if needed |

See `HOSTINGER-UPLOAD.md` for deploy and env var notes.

## 4. Checkout flow (what we tested)

End-to-end path for laybuy orders:

1. `/shop` → product → **Add now** → `/cart`
2. Name + email + weekly tier ($20 / $50 / $80 / $100)
3. **Start recurring** → Airwallex HPP (Payment Intent + installment consent)
4. Webhook `payment_intent.succeeded` + consent events → `applySucceededPaymentIntent` in `src/lib/billing.ts`
5. Success: `/cart/success?order=SLB-…`

**Test order started (may still be unpaid):**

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
curl -s -o NUL -w "home:%{http_code}\n" https://smartlaybuy.com/

# Cron (use real CRON_SECRET from .env)
curl -s -X POST https://smartlaybuy.com/api/cron/weekly-charges \
  -H "Authorization: Bearer YOUR_CRON_SECRET"

# Manual payment sync if webhook delayed
curl -s -X POST https://smartlaybuy.com/api/checkout/sync \
  -H "Content-Type: application/json" \
  -d '{"orderNumber":"SLB-XXXXX"}'

# Regenerate Hostinger ZIP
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
| Schema | `prisma/schema.prisma` |

## 7. Cursor / AI context

Past agent work for this project is in Cursor chat history on **this machine**. On the new computer, open the same GitHub repo and point the agent at **`HANDOFF.md`** plus your goal (e.g. “finish test order SLB-MS1RVA7I” or “add account page for contracts”).

## 8. Not done yet (optional next steps)

- Complete or cancel the open test checkout (`SLB-MS1RVA7I`)
- `/account` — placeholder; no contract list UI yet
- Product photos are copied into `public/products` and mapped at render time (`scripts/sync-product-images.mjs`). The database still stores the original URLs; do not rewrite them in production. Merging this to master deploys the local copies.
- Email contracts via Resend (`RESEND_API_KEY` may be empty)
- Migrate deploy from ZIP upload to GitHub → Hostinger auto-deploy if desired
