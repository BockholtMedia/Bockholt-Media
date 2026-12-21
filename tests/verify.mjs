import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright";
import { captureAttribution, readAttribution } from "../src/lib/attribution.ts";
import { validateContact } from "../src/lib/contact.ts";

const BASE = "http://127.0.0.1:4327";
const PAGES = [
  "/",
  "/services/websites/",
  "/services/email-referral-automation/",
  "/services/google-chatgpt-seo/",
  "/about/",
  "/contact/",
];

const failures = [];

function assert(condition, message) {
  if (!condition) failures.push(message);
}

function memoryStorage() {
  const store = new Map();
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
  };
}

async function waitForServer(url, attempts = 40) {
  for (let i = 0; i < attempts; i += 1) {
    try {
      const response = await fetch(url);
      if (response.ok || response.status === 404) return;
    } catch {
      // still starting
    }
    await delay(250);
  }
  throw new Error(`Server did not start at ${url}`);
}

function extractJsonLd(html) {
  const blocks = [];
  const pattern = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match;
  while ((match = pattern.exec(html))) {
    blocks.push(match[1]);
  }
  return blocks;
}

function extractInternalLinks(html) {
  const links = new Set();
  const pattern = /href=["']([^"']+)["']/gi;
  let match;
  while ((match = pattern.exec(html))) {
    const href = match[1];
    if (href.startsWith("/") && !href.startsWith("//")) {
      links.add(href.split("#")[0] || "/");
    }
  }
  return [...links];
}

function runUnitTests() {
  const invalid = validateContact({
    name: "",
    email: "not-an-email",
    businessName: "",
    websiteUrl: "notaurl",
    helpWith: "",
    message: "short",
  });
  assert(!invalid.ok, "Expected empty contact form to fail validation");
  if (!invalid.ok) {
    assert(Boolean(invalid.errors.name), "Expected name error");
    assert(Boolean(invalid.errors.email), "Expected email error");
    assert(Boolean(invalid.errors.businessName), "Expected business name error");
    assert(Boolean(invalid.errors.websiteUrl), "Expected website URL error");
    assert(Boolean(invalid.errors.helpWith), "Expected help-with error");
    assert(Boolean(invalid.errors.message), "Expected message error");
  }

  const valid = validateContact({
    name: "Alex Rivera",
    email: "alex@example.com",
    businessName: "Rivera Plumbing",
    websiteUrl: "riveraplumbing.example",
    helpWith: "all",
    message: "We need a new site and follow-up emails.",
  });
  assert(valid.ok, "Expected a complete contact form to pass validation");
  if (valid.ok) {
    assert(valid.data.websiteUrl === "https://riveraplumbing.example", "Expected website URL to be normalized");
  }

  const storage = memoryStorage();
  const captured = captureAttribution(
    "?utm_source=google&utm_medium=cpc&utm_campaign=spring&utm_term=websites&utm_content=hero&gclid=test-gclid&msclkid=test-msclkid",
    "http://127.0.0.1:4327/?utm_source=google",
    "https://www.google.com/",
    storage,
  );
  assert(captured.utm_source === "google", "Expected utm_source capture");
  assert(captured.utm_medium === "cpc", "Expected utm_medium capture");
  assert(captured.utm_campaign === "spring", "Expected utm_campaign capture");
  assert(captured.utm_term === "websites", "Expected utm_term capture");
  assert(captured.utm_content === "hero", "Expected utm_content capture");
  assert(captured.gclid === "test-gclid", "Expected gclid capture");
  assert(captured.msclkid === "test-msclkid", "Expected msclkid capture");
  assert(captured.landingPage?.includes("utm_source=google"), "Expected landing page capture");
  assert(captured.referrer === "https://www.google.com/", "Expected referrer capture");
  assert(readAttribution(storage).gclid === "test-gclid", "Expected attribution to persist in storage");
}

async function runHttpTests() {
  const seen = new Set();
  const queue = [...PAGES, "/404-does-not-exist"];

  for (const path of PAGES) {
    const response = await fetch(`${BASE}${path}`);
    const html = await response.text();
    assert(response.status === 200, `${path} should return 200, got ${response.status}`);
    assert(html.includes("<html"), `${path} should render HTML`);
    assert(html.includes("Bockholt Media"), `${path} should mention Bockholt Media`);
    assert(/<title>[^<]+<\/title>/.test(html), `${path} should have a title`);
    assert(html.includes('rel="canonical"'), `${path} should have a canonical URL`);
    assert(html.includes('property="og:title"'), `${path} should have Open Graph tags`);

    const blocks = extractJsonLd(html);
    assert(blocks.length > 0, `${path} should include JSON-LD`);
    for (const block of blocks) {
      try {
        const data = JSON.parse(block);
        const entries = Array.isArray(data) ? data : [data];
        for (const entry of entries) {
          assert(entry["@context"] === "https://schema.org", `${path} JSON-LD needs @context`);
          assert(Boolean(entry["@type"]), `${path} JSON-LD needs @type`);
        }
      } catch (error) {
        failures.push(`${path} JSON-LD failed to parse: ${error.message}`);
      }
    }

    for (const link of extractInternalLinks(html)) {
      if (!seen.has(link)) queue.push(link);
    }
  }

  const missing = await fetch(`${BASE}/this-page-should-not-exist`);
  assert(missing.status === 404, `Unknown routes should return 404, got ${missing.status}`);
  const missingHtml = await missing.text();
  assert(missingHtml.includes("Back to home"), "Custom 404 should link home");

  while (queue.length) {
    const link = queue.shift();
    if (!link || seen.has(link)) continue;
    seen.add(link);
    if (link.startsWith("/api/")) continue;
    const response = await fetch(`${BASE}${link}`);
    if (link === "/404-does-not-exist" || link === "/this-page-should-not-exist") {
      assert(response.status === 404, `${link} should 404`);
      continue;
    }
    assert(response.status === 200, `Internal link ${link} returned ${response.status}`);
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("text/html")) {
      const html = await response.text();
      for (const next of extractInternalLinks(html)) {
        if (!seen.has(next)) queue.push(next);
      }
    }
  }

  const robots = await fetch(`${BASE}/robots.txt`);
  const robotsText = await robots.text();
  assert(robots.status === 200, "robots.txt should exist");
  for (const bot of [
    "Googlebot",
    "Bingbot",
    "GPTBot",
    "ChatGPT-User",
    "OAI-SearchBot",
    "ClaudeBot",
    "PerplexityBot",
    "Google-Extended",
  ]) {
    assert(robotsText.includes(`User-agent: ${bot}`), `robots.txt should allow ${bot}`);
  }
  assert(robotsText.includes("Sitemap:"), "robots.txt should reference the sitemap");

  const llms = await fetch(`${BASE}/llms.txt`);
  const llmsText = await llms.text();
  assert(llms.status === 200, "llms.txt should exist");
  assert(llmsText.includes("Bockholt Media"), "llms.txt should describe Bockholt Media");
  assert(llmsText.includes("/services/websites"), "llms.txt should list the websites service");
  assert(llmsText.includes("/services/email-referral-automation"), "llms.txt should list email automation");
  assert(llmsText.includes("/services/google-chatgpt-seo"), "llms.txt should list search optimization");

  const sitemapIndex = await fetch(`${BASE}/sitemap-index.xml`);
  const sitemapIndexText = await sitemapIndex.text();
  assert(sitemapIndex.status === 200, "sitemap-index.xml should exist");
  const sitemapUrlMatch = sitemapIndexText.match(/<loc>([^<]+)<\/loc>/);
  assert(Boolean(sitemapUrlMatch), "sitemap index should list a sitemap");
  if (sitemapUrlMatch) {
    const sitemapPath = new URL(sitemapUrlMatch[1]).pathname;
    const sitemap = await fetch(`${BASE}${sitemapPath}`);
    const sitemapText = await sitemap.text();
    assert(sitemap.status === 200, "sitemap should exist");
    for (const path of PAGES) {
      const expected = path === "/" ? "/" : path;
      assert(sitemapText.includes(expected), `sitemap should include ${path}`);
    }
  }

  const badPost = await fetch(`${BASE}/api/contact/`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ name: "", email: "bad", businessName: "", helpWith: "", message: "" }),
  });
  assert(badPost.status === 400, "Invalid contact POST should return 400");

  const goodPost = await fetch(`${BASE}/api/contact/`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      name: "Alex Rivera",
      email: "alex@example.com",
      businessName: "Rivera Plumbing",
      helpWith: "websites",
      message: "Please tell me about a small business website.",
      attribution: { utm_source: "google", gclid: "abc", landingPage: `${BASE}/` },
    }),
  });
  const goodJson = await goodPost.json();
  assert(goodPost.status === 200, "Valid contact POST should succeed in demo mode");
  assert(goodJson.ok === true, "Valid contact POST should return ok");
  assert(goodJson.mode === "demo", "Without a webhook, contact POST should use demo mode");
}

async function runBrowserTests() {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });
  const page = await browser.newPage();

  await page.goto(
    `${BASE}/contact/?utm_source=google&utm_medium=cpc&utm_campaign=spring&utm_term=seo&utm_content=ad1&gclid=browser-gclid&msclkid=browser-msclkid`,
    { waitUntil: "networkidle" },
  );

  const stored = await page.evaluate(() => sessionStorage.getItem("bockholt-attribution"));
  assert(Boolean(stored), "Attribution should persist in sessionStorage");
  if (stored) {
    const parsed = JSON.parse(stored);
    assert(parsed.utm_source === "google", "Browser should capture utm_source");
    assert(parsed.gclid === "browser-gclid", "Browser should capture gclid");
    assert(parsed.msclkid === "browser-msclkid", "Browser should capture msclkid");
  }

  await page.click("button[type='submit']");
  await page.waitForSelector("[data-form-status]:not(.hidden)");
  const invalidStatus = await page.locator("[data-form-status]").innerText();
  assert(invalidStatus.toLowerCase().includes("fix"), "Empty form submit should show a validation message");
  const nameInvalid = await page.locator("#contact-page-form-name").getAttribute("aria-invalid");
  assert(nameInvalid === "true", "Name field should be marked invalid");

  let posted = null;
  await page.route("**/api/contact/**", async (route) => {
    posted = route.request().postDataJSON();
    await route.continue();
  });

  await page.fill("#contact-page-form-name", "Alex Rivera");
  await page.fill("#contact-page-form-email", "alex@example.com");
  await page.fill("#contact-page-form-business", "Rivera Plumbing");
  await page.selectOption("#contact-page-form-help", "all");
  await page.fill("#contact-page-form-message", "We want a website and referral emails.");
  await page.click("button[type='submit']");
  await page.waitForFunction(() => {
    const status = document.querySelector("[data-form-status]");
    return status && /thanks/i.test(status.textContent || "");
  });

  assert(posted?.attribution?.utm_source === "google", "Form submission should include utm_source");
  assert(posted?.attribution?.gclid === "browser-gclid", "Form submission should include gclid");
  assert(posted?.attribution?.msclkid === "browser-msclkid", "Form submission should include msclkid");
  assert(Boolean(posted?.attribution?.landingPage), "Form submission should include landing page");

  await browser.close();
}

async function main() {
  runUnitTests();

  const server = spawn("node", ["./dist/server/entry.mjs"], {
    cwd: new URL("..", import.meta.url),
    env: { ...process.env, HOST: "127.0.0.1", PORT: "4327" },
    stdio: "pipe",
  });

  let serverOutput = "";
  server.stdout.on("data", (chunk) => {
    serverOutput += chunk.toString();
  });
  server.stderr.on("data", (chunk) => {
    serverOutput += chunk.toString();
  });

  try {
    await waitForServer(`${BASE}/`);
    await runHttpTests();
    await runBrowserTests();
  } catch (error) {
    failures.push(error instanceof Error ? error.message : String(error));
    if (serverOutput) failures.push(serverOutput);
  } finally {
    server.kill("SIGTERM");
  }

  if (failures.length) {
    console.error("Verification failed:");
    for (const failure of failures) console.error(`- ${failure}`);
    process.exit(1);
  }

  console.log("All verification checks passed.");
}

main();
