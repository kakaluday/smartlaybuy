/**
 * Create reusable Airwallex Payment Links for weekly instalments: $20, $50, $80 NZD.
 *
 * Requires in .env:
 *   AIRWALLEX_CLIENT_ID=
 *   AIRWALLEX_API_KEY=
 *   AIRWALLEX_ENV=demo|prod
 *
 * Usage: node scripts/create-airwallex-payment-links.mjs [--force]
 */
import "dotenv/config";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outFile = path.join(__dirname, "..", "data", "payment-links.json");
const AMOUNTS = [20, 50, 80, 100];

function baseUrl(env) {
  return env === "prod" ? "https://api.airwallex.com" : "https://api-demo.airwallex.com";
}

async function login(env) {
  const clientId = process.env.AIRWALLEX_CLIENT_ID?.trim();
  const apiKey = process.env.AIRWALLEX_API_KEY?.trim();
  if (!clientId || !apiKey) {
    throw new Error(
      "Missing AIRWALLEX_CLIENT_ID or AIRWALLEX_API_KEY in .env\n" +
        "Add them from Airwallex web app → Developer → API keys, then re-run this script.",
    );
  }

  const res = await fetch(`${baseUrl(env)}/api/v1/authentication/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      "x-client-id": clientId,
      "x-api-key": apiKey,
    },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.token) {
    throw new Error(`Login failed (${res.status}): ${body.message || body.code || JSON.stringify(body)}`);
  }
  return body.token;
}

async function createLink(token, env, amount) {
  const title = `Smart Laybuy — $${amount}/week instalment`;
  const description =
    `Weekly Smart Laybuy payment of $${amount} NZD toward your selected product. ` +
    `Please put the product name or agreement number in the reference field. ` +
    `Smart Laybuy Limited — goods ship when paid in full.`;

  const res = await fetch(`${baseUrl(env)}/api/v1/pa/payment_links/create`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
      "x-api-version": "2024-06-14",
    },
    body: JSON.stringify({
      amount,
      currency: "NZD",
      title,
      description,
      reusable: true,
      collectable_shopper_info: {
        message: true,
        phone_number: true,
        reference: true,
        shipping_address: false,
        billing_address: false,
      },
      metadata: {
        merchant: "smartlaybuy",
        weekly_amount: String(amount),
      },
    }),
  });

  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.id || !body.url) {
    throw new Error(
      `Create $${amount} link failed (${res.status}): ${body.message || body.code || JSON.stringify(body)}`,
    );
  }
  return { id: body.id, url: body.url, title };
}

async function main() {
  const force = process.argv.includes("--force");
  const env = process.env.AIRWALLEX_ENV || "demo";

  if (!force && fs.existsSync(outFile)) {
    const existing = JSON.parse(fs.readFileSync(outFile, "utf8"));
    if (existing?.links?.length === AMOUNTS.length) {
      console.log("Payment links already exist. Use --force to recreate.\n");
      for (const l of existing.links) console.log(`  $${l.weeklyDollars} → ${l.url}`);
      return;
    }
  }

  console.log(`Creating reusable payment links on Airwallex (${env})…`);
  const token = await login(env);
  const links = [];

  for (const amount of AMOUNTS) {
    console.log(`Creating $${amount}…`);
    const created = await createLink(token, env, amount);
    links.push({
      weeklyDollars: amount,
      amount,
      currency: "NZD",
      id: created.id,
      url: created.url,
      title: created.title,
      reusable: true,
      createdAt: new Date().toISOString(),
      env,
    });
    console.log(`  ✓ ${created.url}`);
  }

  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(
    outFile,
    JSON.stringify({ updatedAt: new Date().toISOString(), env, links }, null, 2),
  );
  console.log(`\nSaved ${outFile}`);
  console.log("All product pages can now show Pay $20 / $50 / $80.");
}

main().catch((e) => {
  console.error("\n" + (e.message || e));
  process.exit(1);
});
