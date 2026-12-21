import { ATTRIBUTION_KEYS, type Attribution } from "./contact";

export const ATTRIBUTION_STORAGE_KEY = "bockholt-attribution";

const CAMPAIGN_KEYS = ATTRIBUTION_KEYS.filter(
  (key) => key !== "landingPage" && key !== "referrer",
);

type StorageLike = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

export function readAttribution(storage: StorageLike): Attribution {
  try {
    const raw = storage.getItem(ATTRIBUTION_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return {};
    const source = parsed as Record<string, unknown>;
    const attribution: Attribution = {};
    for (const key of ATTRIBUTION_KEYS) {
      const value = source[key];
      if (typeof value === "string" && value) attribution[key] = value;
    }
    return attribution;
  } catch {
    return {};
  }
}

export function captureAttribution(
  search: string,
  landingPage: string,
  referrer: string,
  storage: StorageLike,
): Attribution {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const current = readAttribution(storage);
  const next: Attribution = { ...current };

  for (const key of CAMPAIGN_KEYS) {
    const value = params.get(key);
    if (value) next[key] = value.slice(0, 500);
  }

  if (!next.landingPage) next.landingPage = landingPage.slice(0, 500);
  if (!next.referrer && referrer) next.referrer = referrer.slice(0, 500);

  storage.setItem(ATTRIBUTION_STORAGE_KEY, JSON.stringify(next));
  return next;
}
