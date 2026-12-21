export const HELP_OPTIONS = [
  { value: "websites", label: "Websites" },
  { value: "email-referral-automation", label: "Automated & Referral Emails" },
  { value: "google-chatgpt-seo", label: "Google & ChatGPT Optimization" },
  { value: "all", label: "All of the Above" },
] as const;

export type HelpValue = (typeof HELP_OPTIONS)[number]["value"];

export const ATTRIBUTION_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "gclid",
  "msclkid",
  "landingPage",
  "referrer",
] as const;

export type Attribution = Partial<Record<(typeof ATTRIBUTION_KEYS)[number], string>>;

export type ContactInput = {
  name?: string;
  email?: string;
  businessName?: string;
  websiteUrl?: string;
  helpWith?: string;
  message?: string;
  companyFax?: string;
  attribution?: Attribution;
};

export type ContactData = {
  name: string;
  email: string;
  businessName: string;
  websiteUrl: string;
  helpWith: HelpValue;
  message: string;
  attribution: Attribution;
};

export type FieldErrors = Partial<Record<keyof ContactData | "form", string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HELP_VALUES = new Set<string>(HELP_OPTIONS.map((option) => option.value));

function trim(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

export function normalizeWebsiteUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  return withProtocol;
}

export function isValidWebsiteUrl(value: string): boolean {
  if (!value) return true;
  try {
    const url = new URL(normalizeWebsiteUrl(value));
    return (url.protocol === "http:" || url.protocol === "https:") && Boolean(url.hostname.includes("."));
  } catch {
    return false;
  }
}

export function sanitizeAttribution(input: unknown): Attribution {
  if (!input || typeof input !== "object") return {};
  const source = input as Record<string, unknown>;
  const attribution: Attribution = {};
  for (const key of ATTRIBUTION_KEYS) {
    const value = source[key];
    if (typeof value === "string" && value.trim()) {
      attribution[key] = value.trim().slice(0, 500);
    }
  }
  return attribution;
}

export function validateContact(input: ContactInput):
  | { ok: true; data: ContactData; honeypot: boolean }
  | { ok: false; errors: FieldErrors } {
  const name = trim(input.name, 120);
  const email = trim(input.email, 254).toLowerCase();
  const businessName = trim(input.businessName, 160);
  const websiteUrlRaw = trim(input.websiteUrl, 300);
  const helpWith = trim(input.helpWith, 80);
  const message = trim(input.message, 4000);
  const honeypot = Boolean(trim(input.companyFax, 200));
  const errors: FieldErrors = {};

  if (name.length < 2) errors.name = "Enter your name.";
  if (!EMAIL_RE.test(email)) errors.email = "Enter a valid email address.";
  if (businessName.length < 2) errors.businessName = "Enter your business name.";
  if (websiteUrlRaw && !isValidWebsiteUrl(websiteUrlRaw)) {
    errors.websiteUrl = "Enter a valid website URL, or leave this blank.";
  }
  if (!HELP_VALUES.has(helpWith)) errors.helpWith = "Choose what you need help with.";
  if (message.length < 10) errors.message = "Tell us a little more — at least 10 characters.";

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    honeypot,
    data: {
      name,
      email,
      businessName,
      websiteUrl: websiteUrlRaw ? normalizeWebsiteUrl(websiteUrlRaw) : "",
      helpWith: helpWith as HelpValue,
      message,
      attribution: sanitizeAttribution(input.attribution),
    },
  };
}

export function isSafeWebhookUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}
