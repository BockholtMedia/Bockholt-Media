# Bockholt Media

Marketing website for Bockholt Media: small business websites, automated and referral emails, and Google & ChatGPT search optimization.

## Placeholders to replace

These are intentionally unfilled. Do not invent replacements.

- `[Your City / Service Area]`
- `[Founder Story Placeholder]`
- `[Contact Email Placeholder]`
- `PUBLIC_SITE_URL` / `[Your Website URL]`

## Local development

```bash
npm install
cp .env.example .env
npm run dev
```

Preview the production build:

```bash
npm run build
HOST=127.0.0.1 PORT=4321 npm start
```

## Environment variables

Copy `.env.example` to `.env` and fill in values as they become available. Leave optional values empty until they are real.

| Variable | Scope | Purpose |
| --- | --- | --- |
| `PUBLIC_SITE_URL` | Public | Canonical tags, Open Graph, sitemap, `robots.txt`, and `llms.txt`. Replace with the live domain before launch. |
| `CONTACT_WEBHOOK_URL` | Server only | CRM webhook for `POST /api/contact`. Never prefix this with `PUBLIC_`. |
| `PUBLIC_GA4_ID` | Public | Google Analytics 4 measurement ID. Injected only when set. |
| `PUBLIC_GTM_ID` | Public | Google Tag Manager container ID. Injected only when set. |
| `PUBLIC_GSC_VERIFICATION` | Public | Google Search Console verification token. Injected only when set. |
| `PUBLIC_CLARITY_ID` | Public | Microsoft Clarity project ID. Injected only when set. |

Set `DEPLOY_TARGET=cloudflare` only when building for Cloudflare Workers.

## Contact form and CRM

`POST /api/contact` validates the form and forwards a JSON payload to `CONTACT_WEBHOOK_URL` when that server-only environment variable is set.

If `CONTACT_WEBHOOK_URL` is empty, the form still works and returns a preview/demo confirmation so the site can be tested before a CRM is connected.

The payload includes the form fields plus attribution captured from the landing URL:

- `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`
- `gclid`, `msclkid`
- `landingPage`, `referrer`

## Tests

```bash
npm test
```

`npm test` starts the production Node server from `dist/` and checks routes, internal links, `robots.txt`, `llms.txt`, the sitemap, JSON-LD schema, the contact form, and UTM/`gclid`/`msclkid` attribution. Run `npm run build` first.

## Production builds

Default adapter is `@astrojs/node` in standalone mode:

```bash
npm run build
HOST=0.0.0.0 PORT=4321 npm start
```

For Cloudflare Workers:

```bash
npm run build:cloudflare
npx cf deploy --prebuilt
```

`@astrojs/cloudflare` v15 writes Build Output to `.cloudflare/output/v1/`, not `dist/`. Preview deployments use `npx cf previews deploy`, which rebuilds with Preview Build Output. `npx cf previews deploy --prebuilt` only works after that preview build. Wrangler 4 refuses `wrangler preview` when that Build Output is present.

Set `PUBLIC_SITE_URL` to the live domain before the production build so canonical URLs, the sitemap, `robots.txt`, and `llms.txt` are correct.
