// @ts-check
import { defineConfig, envField } from "astro/config";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import node from "@astrojs/node";
import cloudflare from "@astrojs/cloudflare";

const site = process.env.PUBLIC_SITE_URL || "https://your-domain.example";
const useCloudflare =
  process.env.DEPLOY_TARGET === "cloudflare" || process.env.WORKERS_CI === "1";

export default defineConfig({
  site,
  trailingSlash: "always",
  output: "static",
  session: false,
  server: {
    host: true,
  },
  adapter: useCloudflare
    ? cloudflare()
    : node({
        mode: "standalone",
        bodySizeLimit: 32 * 1024,
      }),
  integrations: [
    sitemap({
      filter: (page) => !page.includes("/api/") && !page.endsWith("/404"),
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
  env: {
    schema: {
      CONTACT_WEBHOOK_URL: envField.string({
        context: "server",
        access: "secret",
        optional: true,
      }),
      PUBLIC_SITE_URL: envField.string({
        context: "client",
        access: "public",
        optional: true,
      }),
      PUBLIC_GA4_ID: envField.string({
        context: "client",
        access: "public",
        optional: true,
      }),
      PUBLIC_GTM_ID: envField.string({
        context: "client",
        access: "public",
        optional: true,
      }),
      PUBLIC_GSC_VERIFICATION: envField.string({
        context: "client",
        access: "public",
        optional: true,
      }),
      PUBLIC_CLARITY_ID: envField.string({
        context: "client",
        access: "public",
        optional: true,
      }),
    },
  },
});
