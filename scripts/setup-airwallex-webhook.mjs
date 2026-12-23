import { config } from "dotenv";
import { randomUUID } from "crypto";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
config({ path: join(root, ".env") });

const APP_URL = (process.env.NEXT_PUBLIC_APP_URL || "https://www.smartlaybuy.com").replace(/\/+$/, "");
const WEBHOOK_URL = `${APP_URL}/api/airwallex/webhook`;
const EVENTS = [
  "payment_intent.succeeded",
  "payment_consent.verified",
  "payment_consent.created",
];

function env() {
  return process.env.AIRWALLEX_ENV === "prod" ? "prod" : "demo";
}

function baseUrl() {
  return env() === "prod" ? "https://api.airwallex.com" : "https://api-demo.airwallex.com";
}

async function login() {
  const clientId = process.env.AIRWALLEX_CLIENT_ID?.trim();
  const apiKey = process.env.AIRWALLEX_API_KEY?.trim();
  if (!clientId || !apiKey) throw new Error("Missing AIRWALLEX_CLIENT_ID or AIRWALLEX_API_KEY");

  const res = await fetch(`${baseUrl()}/api/v1/authentication/login`, {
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
    throw new Error(`Login failed (${res.status}): ${body.message || JSON.stringify(body)}`);
  }
  return { token: body.token, basic: Buffer.from(`${clientId}:${apiKey}`).toString("base64") };
}

function authHeaders(auth) {
  return {
    Accept: "application/json",
    Authorization: `Bearer ${auth.token}`,
    "x-api-version": "2024-06-14",
  };
}

function basicHeaders(auth) {
  return {
    Accept: "application/json",
    Authorization: `Basic ${auth.basic}`,
    "Content-Type": "application/json",
    "x-api-version": "2024-06-14",
  };
}

async function listWebhooks(auth) {
  for (const headers of [authHeaders(auth), basicHeaders(auth)]) {
    const res = await fetch(`${baseUrl()}/api/v1/webhooks`, { headers });
    const body = await res.json().catch(() => ({}));
    if (res.ok) return body.items || [];
  }
  throw new Error("List webhooks failed with bearer and basic auth");
}

async function createWebhook(auth) {
  const payload = {
    request_id: randomUUID(),
    url: WEBHOOK_URL,
    version: "2024-06-14",
    events: EVENTS,
  };

  for (const headers of [authHeaders(auth), basicHeaders(auth)]) {
    const res = await fetch(`${baseUrl()}/api/v1/webhooks/create`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = await res.json().catch(() => ({}));
    if (res.ok) return body;
  }
  throw new Error("Create webhook failed with bearer and basic auth");
}

async function main() {
  const auth = await login();
  const existing = await listWebhooks(auth);
  const match = existing.find((w) => w.url === WEBHOOK_URL);

  if (match) {
    console.log(JSON.stringify({ action: "existing", id: match.id, url: match.url, secret: match.secret }));
    return;
  }

  const created = await createWebhook(auth);
  console.log(JSON.stringify({ action: "created", id: created.id, url: created.url, secret: created.secret }));
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
