import "dotenv/config";

const env = process.env.AIRWALLEX_ENV || "prod";
const base = env === "prod" ? "https://api.airwallex.com" : "https://api-demo.airwallex.com";
const clientId = process.env.AIRWALLEX_CLIENT_ID.trim();
const apiKey = process.env.AIRWALLEX_API_KEY.trim();

async function main() {
  const loginRes = await fetch(`${base}/api/v1/authentication/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      "x-client-id": clientId,
      "x-api-key": apiKey,
    },
  });
  const login = await loginRes.json();
  console.log("login", loginRes.status, login.token ? "token_ok" : login);

  const token = login.token;
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json",
    Authorization: `Bearer ${token}`,
    "x-api-version": "2024-06-14",
  };

  // Probe account / payment config
  for (const path of [
    "/api/v1/account",
    "/api/v1/pa/config/payment_method_types",
    "/api/v1/pa/payment_links?page_size=5",
  ]) {
    const res = await fetch(`${base}${path}`, { headers: { Authorization: `Bearer ${token}`, Accept: "application/json", "x-api-version": "2024-06-14" } });
    const body = await res.json().catch(() => ({}));
    console.log("\nGET", path, res.status);
    console.log(JSON.stringify(body, null, 2).slice(0, 1200));
  }

  // Minimal create attempts
  const attempts = [
    {
      name: "minimal NZD reusable",
      body: { amount: 20, currency: "NZD", title: "Smart Laybuy $20", reusable: true },
    },
    {
      name: "minimal NZD one-time",
      body: { amount: 20, currency: "NZD", title: "Smart Laybuy $20 once", reusable: false },
    },
    {
      name: "flexible NZD",
      body: {
        title: "Smart Laybuy flexible",
        reusable: true,
        default_currency: "NZD",
        supported_currencies: ["NZD"],
      },
    },
  ];

  for (const attempt of attempts) {
    const res = await fetch(`${base}/api/v1/pa/payment_links/create`, {
      method: "POST",
      headers,
      body: JSON.stringify(attempt.body),
    });
    const body = await res.json().catch(() => ({}));
    console.log("\nCREATE", attempt.name, res.status);
    console.log(JSON.stringify(body, null, 2).slice(0, 800));
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
