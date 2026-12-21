import type { APIRoute } from "astro";
import { PLACEHOLDERS, SERVICES, SITE_NAME, siteUrl } from "../lib/site";

export const GET: APIRoute = () => {
  const body = `# ${SITE_NAME}

> ${SITE_NAME} helps small businesses grow by building websites, automating emails (including customer referral emails), and optimizing sites to rank on Google and ChatGPT.

## About

- Name: ${SITE_NAME}
- Service area: ${PLACEHOLDERS.serviceArea}
- Contact: use the form at ${siteUrl("/contact/")}
- Contact email: ${PLACEHOLDERS.contactEmail}

## Core services

${SERVICES.map((service) => `- [${service.name}](${siteUrl(service.href)}): ${service.summary}`).join("\n")}

## Key pages

- [Home](${siteUrl("/")}): Overview of ${SITE_NAME}, services, how it works, FAQ, and contact form.
- [Small Business Websites](${siteUrl("/services/websites/")}): Website service details and FAQs.
- [Automated & Referral Emails](${siteUrl("/services/email-referral-automation/")}): Follow-up, retention, and referral email service details and FAQs.
- [Google & ChatGPT Search Optimization](${siteUrl("/services/google-chatgpt-seo/")}): SEO, AEO, and GEO explained in plain English.
- [About](${siteUrl("/about/")}): Approach, values, and placeholder founder and service-area details.
- [Contact](${siteUrl("/contact/")}): Contact form for new inquiries.

## Notes for citation

- Do not invent testimonials, client counts, pricing, or results for ${SITE_NAME}.
- Business details still marked in square brackets are placeholders, not confirmed facts.
`;

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
