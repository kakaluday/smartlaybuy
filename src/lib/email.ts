export type EmailAttachment = {
  filename: string;
  content: Buffer | string;
};

type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  attachments?: EmailAttachment[];
};

export type SendEmailResult =
  | { ok: true; id?: string; skipped?: boolean }
  | { ok: false; error: string };

const FALLBACK_FROM = "Smart Laybuy <onboarding@resend.dev>";

export function resolveEmailFrom() {
  const from = process.env.EMAIL_FROM?.trim() || process.env.RESEND_FROM?.trim() || "";
  if (from) return { from, fallback: false };
  return { from: FALLBACK_FROM, fallback: true };
}

export function merchantNotificationEmail() {
  return process.env.ORDER_NOTIFICATION_EMAIL?.trim() || "contact@newgenweb.tech";
}

function encodeAttachment(attachment: EmailAttachment) {
  const content =
    typeof attachment.content === "string"
      ? attachment.content
      : attachment.content.toString("base64");
  const encoded: { filename: string; content: string; content_type?: string } = {
    filename: attachment.filename,
    content,
  };
  if (attachment.filename.toLowerCase().endsWith(".pdf")) {
    encoded.content_type = "application/pdf";
  }
  return encoded;
}

/**
 * Sends email via Resend when RESEND_API_KEY is set.
 * Otherwise skips send so local/dev signup still works (contract remains viewable in-app).
 */
export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const { from, fallback } = resolveEmailFrom();

  if (fallback) {
    console.warn("[email] EMAIL_FROM and RESEND_FROM are unset — using onboarding@resend.dev");
  }

  if (!apiKey) {
    console.warn("[email] RESEND_API_KEY not set — skipping send to", input.to, "subject:", input.subject);
    return { ok: true, skipped: true };
  }

  try {
    const payload: Record<string, unknown> = {
      from,
      to: [input.to],
      subject: input.subject,
      html: input.html,
    };
    if (input.attachments?.length) {
      payload.attachments = input.attachments.map(encodeAttachment);
    }

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const raw = await res.text();
    let data: { id?: string; message?: string } = {};
    try {
      data = raw ? (JSON.parse(raw) as { id?: string; message?: string }) : {};
    } catch {
      data = {};
    }

    if (!res.ok) {
      console.error("[email] Resend rejected send", {
        status: res.status,
        to: input.to,
        subject: input.subject,
        body: raw.slice(0, 1000),
      });
      return { ok: false, error: data.message || `Resend HTTP ${res.status}` };
    }
    return { ok: true, id: data.id };
  } catch (err) {
    const error = err instanceof Error ? err.message : "Email send failed";
    console.error("[email] Resend request failed", { to: input.to, subject: input.subject, error });
    return { ok: false, error };
  }
}
