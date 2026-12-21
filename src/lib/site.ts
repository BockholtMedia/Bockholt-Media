export const SITE_NAME = "Bockholt Media";
export const SITE_TAGLINE = "Get found. Get followed up. Get referred.";

export const PLACEHOLDERS = {
  serviceArea: "[Your City / Service Area]",
  founderName: "[Founder Name]",
  founderStory: "[Founder Name]",
  contactEmail: "[hello@bockholtmedia.com]",
  websiteUrl: "[bockholtmedia.com]",
  phone: "[(555) 000-0000]",
} as const;

export const NAV = [
  { href: "/services/websites/", label: "Websites" },
  { href: "/services/email-referral-automation/", label: "Emails" },
  { href: "/services/google-chatgpt-seo/", label: "Search" },
  { href: "/about/", label: "About" },
  { href: "/contact/", label: "Contact" },
] as const;

export const SERVICES = [
  {
    href: "/services/websites/",
    slug: "websites",
    name: "Websites That Book",
    shortName: "Websites That Book",
    summary:
      "Fast, clean, mobile-first websites built so neighbors can understand the offer and get in touch.",
    eyebrow: "01",
  },
  {
    href: "/services/email-referral-automation/",
    slug: "email-referral-automation",
    name: "Automated & Referral Emails",
    shortName: "Automated & Referral Emails",
    summary:
      "Friendly follow-ups, seasonal check-ins, and referral nudges so customers hear from you after the first hello.",
    eyebrow: "02",
  },
  {
    href: "/services/google-chatgpt-seo/",
    slug: "google-chatgpt-seo",
    name: "Google + ChatGPT Search Optimization",
    shortName: "Google + ChatGPT Search",
    summary:
      "Plain-English search work so the business can show up in Google and in AI recommendations.",
    eyebrow: "03",
  },
] as const;

export function siteUrl(path = "/"): string {
  const base = (import.meta.env.SITE || "https://your-domain.example").replace(/\/$/, "");
  if (!path || path === "/") return `${base}/`;
  const normalized = path.startsWith("/") ? path : `/${path}`;
  if (/\.[a-z0-9]+$/i.test(normalized) || normalized.endsWith("/")) {
    return `${base}${normalized}`;
  }
  return `${base}${normalized}/`;
}
