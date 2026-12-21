import type { APIRoute } from "astro";
import { getSecret } from "astro:env/server";
import { isSafeWebhookUrl, validateContact, type ContactInput } from "../../lib/contact";

export const prerender = false;

const WINDOW_MS = 10 * 60 * 1000;
const MAX_HITS = 8;
const hits = new Map<string, number[]>();

function clientKey(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

function rateLimited(key: string): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((time) => now - time < WINDOW_MS);
  recent.push(now);
  hits.set(key, recent);
  return recent.length > MAX_HITS;
}

async function readBody(request: Request): Promise<ContactInput> {
  const contentType = request.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return (await request.json()) as ContactInput;
  }

  const form = await request.formData();
  return {
    name: String(form.get("name") ?? ""),
    email: String(form.get("email") ?? ""),
    businessName: String(form.get("businessName") ?? ""),
    websiteUrl: String(form.get("websiteUrl") ?? ""),
    helpWith: String(form.get("helpWith") ?? ""),
    message: String(form.get("message") ?? ""),
    companyFax: String(form.get("companyFax") ?? ""),
  };
}

function wantsHtml(request: Request): boolean {
  const accept = request.headers.get("accept") || "";
  return accept.includes("text/html") && !accept.includes("application/json");
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

export const POST: APIRoute = async ({ request }) => {
  if (rateLimited(clientKey(request))) {
    const message = "Please wait a few minutes before sending another message.";
    if (wantsHtml(request)) {
      return Response.redirect(new URL("/contact/?error=rate", request.url), 303);
    }
    return json({ ok: false, message }, 429);
  }

  let body: ContactInput;
  try {
    body = await readBody(request);
  } catch {
    return json({ ok: false, message: "We could not read that form submission." }, 400);
  }

  const result = validateContact(body);
  if (!result.ok) {
    if (wantsHtml(request)) {
      return Response.redirect(new URL("/contact/?error=invalid", request.url), 303);
    }
    return json({ ok: false, message: "Please fix the highlighted fields and try again.", errors: result.errors }, 400);
  }

  if (result.honeypot) {
    if (wantsHtml(request)) {
      return Response.redirect(new URL("/contact/?sent=1", request.url), 303);
    }
    return json({ ok: true, mode: "ignored", message: "Thanks — your message is on its way." });
  }

  const webhook = getSecret("CONTACT_WEBHOOK_URL") || process.env.CONTACT_WEBHOOK_URL || "";
  const payload = {
    source: "bockholt-media-website",
    submittedAt: new Date().toISOString(),
    ...result.data,
  };

  if (!webhook) {
    const message =
      "Thanks — your message was received in preview mode. A CRM webhook is not connected yet.";
    if (wantsHtml(request)) {
      return Response.redirect(new URL("/contact/?sent=demo", request.url), 303);
    }
    return json({ ok: true, mode: "demo", message });
  }

  if (!isSafeWebhookUrl(webhook)) {
    return json({ ok: false, message: "The contact form is not configured correctly yet." }, 500);
  }

  try {
    const upstream = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
      redirect: "manual",
      signal: AbortSignal.timeout(8000),
    });

    if (upstream.status < 200 || upstream.status >= 300) {
      return json({ ok: false, message: "We could not deliver that message. Please try again." }, 502);
    }
  } catch {
    return json({ ok: false, message: "We could not deliver that message. Please try again." }, 502);
  }

  const message = "Thanks — your message is on its way.";
  if (wantsHtml(request)) {
    return Response.redirect(new URL("/contact/?sent=1", request.url), 303);
  }
  return json({ ok: true, mode: "webhook", message });
};
