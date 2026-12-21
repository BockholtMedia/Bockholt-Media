export const SITE_NAME = "Bockholt Media";

export const PLACEHOLDERS = {
  serviceArea: "[Your City / Service Area]",
  founderStory: "[Founder Story Placeholder]",
  contactEmail: "[Contact Email Placeholder]",
  websiteUrl: "[Your Website URL]",
} as const;

export const NAV = [
  { href: "/services/websites", label: "Websites" },
  { href: "/services/email-referral-automation", label: "Emails" },
  { href: "/services/google-chatgpt-seo", label: "Search" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
] as const;

export const SERVICES = [
  {
    href: "/services/websites",
    slug: "websites",
    name: "Small Business Websites",
    shortName: "Websites",
    summary:
      "Bockholt Media builds websites for small businesses so visitors can understand the offer and get in touch.",
    eyebrow: "01",
  },
  {
    href: "/services/email-referral-automation",
    slug: "email-referral-automation",
    name: "Automated & Referral Emails",
    shortName: "Automated & Referral Emails",
    summary:
      "Bockholt Media sets up automated emails, including customer referral emails, so follow-up and word of mouth keep moving.",
    eyebrow: "02",
  },
  {
    href: "/services/google-chatgpt-seo",
    slug: "google-chatgpt-seo",
    name: "Google & ChatGPT Search Optimization",
    shortName: "Google & ChatGPT Optimization",
    summary:
      "Bockholt Media optimizes small business sites to rank on Google and ChatGPT, using SEO, AEO, and GEO in plain English.",
    eyebrow: "03",
  },
] as const;

export function siteUrl(path = "/"): string {
  const base = (import.meta.env.SITE || "https://your-domain.example").replace(/\/$/, "");
  if (!path || path === "/") return `${base}/`;
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}
