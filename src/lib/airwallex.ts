import { randomUUID } from "crypto";

export type WeeklyPayAmount = 20 | 50 | 80 | 100;

export const WEEKLY_PAY_AMOUNTS: WeeklyPayAmount[] = [20, 50, 80, 100];

export function airwallexEnv() {
  return process.env.AIRWALLEX_ENV === "prod" ? "prod" : "demo";
}

export function airwallexBaseUrl(env = airwallexEnv()) {
  return env === "prod" ? "https://api.airwallex.com" : "https://api-demo.airwallex.com";
}

type TokenBundle = { token: string; env: string; baseUrl: string };

export async function getAirwallexToken(): Promise<TokenBundle> {
  const clientId = process.env.AIRWALLEX_CLIENT_ID?.trim();
  const apiKey = process.env.AIRWALLEX_API_KEY?.trim();
  const env = airwallexEnv();

  if (!clientId || !apiKey) {
    throw new Error(
      "Missing AIRWALLEX_CLIENT_ID or AIRWALLEX_API_KEY in .env — add them from Airwallex → Developer → API keys",
    );
  }

  const res = await fetch(`${airwallexBaseUrl(env)}/api/v1/authentication/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      "x-client-id": clientId,
      "x-api-key": apiKey,
    },
  });

  const body = (await res.json().catch(() => ({}))) as { token?: string; message?: string; code?: string };
  if (!res.ok || !body.token) {
    throw new Error(`Airwallex login failed (${res.status}): ${body.message || body.code || JSON.stringify(body)}`);
  }
  return { token: body.token, env, baseUrl: airwallexBaseUrl(env) };
}

function authHeaders(token: string) {
  return {
    "Content-Type": "application/json",
    Accept: "application/json",
    Authorization: `Bearer ${token}`,
    "x-api-version": "2024-06-14",
  };
}

export async function createAirwallexCustomer(opts: {
  token: string;
  baseUrl: string;
  email: string;
  firstName: string;
  lastName?: string;
  merchantCustomerId: string;
}) {
  const res = await fetch(`${opts.baseUrl}/api/v1/pa/customers/create`, {
    method: "POST",
    headers: authHeaders(opts.token),
    body: JSON.stringify({
      request_id: randomUUID(),
      merchant_customer_id: opts.merchantCustomerId,
      email: opts.email,
      first_name: opts.firstName,
      last_name: opts.lastName || ".",
    }),
  });
  const body = (await res.json().catch(() => ({}))) as {
    id?: string;
    client_secret?: string;
    message?: string;
    code?: string;
  };
  if (!res.ok || !body.id) {
    throw new Error(`Create customer failed (${res.status}): ${body.message || body.code || JSON.stringify(body)}`);
  }
  return { id: body.id, clientSecret: body.client_secret };
}

export async function createPaymentIntent(opts: {
  token: string;
  baseUrl: string;
  amount: number;
  currency?: string;
  customerId: string;
  merchantOrderId: string;
  descriptor?: string;
  metadata?: Record<string, string>;
  requestId?: string;
}) {
  const res = await fetch(`${opts.baseUrl}/api/v1/pa/payment_intents/create`, {
    method: "POST",
    headers: authHeaders(opts.token),
    body: JSON.stringify({
      request_id: opts.requestId || randomUUID(),
      amount: opts.amount,
      currency: opts.currency ?? "NZD",
      merchant_order_id: opts.merchantOrderId,
      customer_id: opts.customerId,
      descriptor: opts.descriptor?.slice(0, 32) || "Smart Laybuy",
      metadata: opts.metadata,
    }),
  });
  const body = (await res.json().catch(() => ({}))) as {
    id?: string;
    client_secret?: string;
    status?: string;
    message?: string;
    code?: string;
  };
  if (!res.ok || !body.id || !body.client_secret) {
    throw new Error(
      `Create PaymentIntent failed (${res.status}): ${body.message || body.code || JSON.stringify(body)}`,
    );
  }
  return { id: body.id, clientSecret: body.client_secret, status: body.status };
}

export async function listPaymentIntentsByMerchantOrderId(opts: {
  token: string;
  baseUrl: string;
  merchantOrderId: string;
}) {
  const params = new URLSearchParams({
    merchant_order_id: opts.merchantOrderId,
    page_size: "50",
  });
  const res = await fetch(`${opts.baseUrl}/api/v1/pa/payment_intents?${params.toString()}`, {
    headers: authHeaders(opts.token),
  });
  const body = (await res.json().catch(() => ({}))) as {
    items?: Array<Record<string, unknown> & { id?: string; status?: string }>;
    message?: string;
    code?: string;
  };
  if (!res.ok) {
    throw new Error(
      `List PaymentIntents failed (${res.status}): ${body.message || body.code || JSON.stringify(body)}`,
    );
  }
  return body.items ?? [];
}

export async function retrievePaymentIntent(opts: { token: string; baseUrl: string; intentId: string }) {
  const res = await fetch(`${opts.baseUrl}/api/v1/pa/payment_intents/${opts.intentId}`, {
    headers: authHeaders(opts.token),
  });
  const body = (await res.json().catch(() => ({}))) as Record<string, unknown> & {
    id?: string;
    status?: string;
    message?: string;
    code?: string;
  };
  if (!res.ok || !body.id) {
    throw new Error(
      `Retrieve PaymentIntent failed (${res.status}): ${body.message || body.code || JSON.stringify(body)}`,
    );
  }
  return body;
}

export async function retrievePaymentConsent(opts: { token: string; baseUrl: string; consentId: string }) {
  const res = await fetch(`${opts.baseUrl}/api/v1/pa/payment_consents/${opts.consentId}`, {
    headers: authHeaders(opts.token),
  });
  const body = (await res.json().catch(() => ({}))) as Record<string, unknown> & {
    id?: string;
    status?: string;
    message?: string;
    code?: string;
  };
  if (!res.ok || !body.id) {
    throw new Error(
      `Retrieve PaymentConsent failed (${res.status}): ${body.message || body.code || JSON.stringify(body)}`,
    );
  }
  return body;
}

/** Off-session MIT charge using a verified PaymentConsent. */
export async function confirmMitPaymentIntent(opts: {
  token: string;
  baseUrl: string;
  intentId: string;
  customerId: string;
  paymentConsentId: string;
  paymentMethodId: string;
  paymentMethodType?: string;
}) {
  const res = await fetch(`${opts.baseUrl}/api/v1/pa/payment_intents/${opts.intentId}/confirm`, {
    method: "POST",
    headers: authHeaders(opts.token),
    body: JSON.stringify({
      request_id: randomUUID(),
      customer_id: opts.customerId,
      payment_consent_id: opts.paymentConsentId,
      triggered_by: "merchant",
      payment_method: {
        id: opts.paymentMethodId,
        type: opts.paymentMethodType || "card",
      },
      payment_method_options: {
        card: {
          authorization_type: "final_auth",
          auto_capture: true,
        },
      },
    }),
  });
  const body = (await res.json().catch(() => ({}))) as Record<string, unknown> & {
    id?: string;
    status?: string;
    message?: string;
    code?: string;
  };
  if (!res.ok) {
    throw new Error(`Confirm MIT failed (${res.status}): ${body.message || body.code || JSON.stringify(body)}`);
  }
  return body;
}

export function extractConsentAndMethod(intent: Record<string, unknown>) {
  const consentId =
    (typeof intent.payment_consent_id === "string" && intent.payment_consent_id) ||
    (typeof (intent.payment_consent as { id?: string } | undefined)?.id === "string"
      ? (intent.payment_consent as { id: string }).id
      : null);

  const pm = intent.payment_method;
  let methodId: string | null = null;
  let methodType = "card";
  if (typeof pm === "string") {
    methodId = pm;
  } else if (pm && typeof pm === "object" && typeof (pm as { id?: string }).id === "string") {
    methodId = (pm as { id: string }).id;
    if (typeof (pm as { type?: string }).type === "string") methodType = (pm as { type: string }).type;
  }

  const latest = intent.latest_payment_attempt as
    | { payment_method?: { id?: string; type?: string } | string }
    | undefined;
  if (!methodId && latest?.payment_method) {
    if (typeof latest.payment_method === "string") methodId = latest.payment_method;
    else if (latest.payment_method.id) {
      methodId = latest.payment_method.id;
      if (latest.payment_method.type) methodType = latest.payment_method.type;
    }
  }

  return { consentId, methodId, methodType };
}

/** Consent payload for Hosted Payment Page — weekly instalments (recurring MIT). */
export function weeklyInstallmentConsent(opts: {
  weeklyDollars: number;
  weeks: number;
  startDate?: Date;
}) {
  const start = opts.startDate ?? new Date();
  const end = new Date(start);
  end.setDate(end.getDate() + Math.max(opts.weeks, 1) * 7);

  const startDate = start.toISOString().slice(0, 10);
  const endDate = end.toISOString().slice(0, 10);

  return {
    next_triggered_by: "merchant" as const,
    merchant_trigger_reason: "installments" as const,
    terms_of_use: {
      payment_amount_type: "FIXED" as const,
      fixed_payment_amount: opts.weeklyDollars,
      payment_schedule: {
        period: 1,
        period_unit: "WEEK" as const,
      },
      total_billing_cycles: opts.weeks,
      billing_cycle_charge_day: start.getUTCDay() || 1,
      start_date: startDate,
      end_date: endDate,
    },
  };
}

export async function createReusablePaymentLink(opts: {
  token: string;
  baseUrl: string;
  amount: number;
  currency?: string;
  title: string;
  description?: string;
}) {
  const res = await fetch(`${opts.baseUrl}/api/v1/pa/payment_links/create`, {
    method: "POST",
    headers: authHeaders(opts.token),
    body: JSON.stringify({
      amount: opts.amount,
      currency: opts.currency ?? "NZD",
      title: opts.title,
      description: opts.description,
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
        weekly_amount: String(opts.amount),
      },
    }),
  });

  const body = (await res.json().catch(() => ({}))) as {
    id?: string;
    url?: string;
    message?: string;
    code?: string;
  };

  if (!res.ok || !body.id || !body.url) {
    throw new Error(
      `Create payment link failed (${res.status}): ${body.message || body.code || JSON.stringify(body)}`,
    );
  }

  return { id: body.id, url: body.url };
}
