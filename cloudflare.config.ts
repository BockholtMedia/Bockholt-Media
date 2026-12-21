import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "bockholt-media",
    compatibilityDate: "2026-09-23",
    observability: {
      enabled: true,
      traces: {
        enabled: true,
      },
    },
  },
});
