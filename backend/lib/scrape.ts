/**
 * Scrape a competitor page: pull the SEO-visible signals (title, meta, h1),
 * a few price hints, and a content hash so we can detect when the page changes.
 *
 * Best-effort + polite: browser-like UA, 15s timeout, never throws (returns an
 * error field instead) so one dead page doesn't stall a whole scan.
 */

import { createHash } from "node:crypto";
import * as cheerio from "cheerio";

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0 Safari/537.36";

export interface ScrapeResult {
  title: string;
  metaDescription: string;
  h1: string;
  priceHints: string[];
  contentHash: string;
  wordCount: number;
  error?: string;
}

function extractPriceHints(text: string): string[] {
  // Thai baht: ฿1,290 / 1290 บาท / 1,290.- — grab a few distinct matches.
  const re = /(?:฿\s?[\d,]+(?:\.\d+)?)|(?:[\d,]+(?:\.\d+)?\s?(?:บาท|บ\.|-\.))/g;
  const found = text.match(re) ?? [];
  return [...new Set(found.map((s) => s.trim()))].slice(0, 8);
}

export async function scrapePage(url: string): Promise<ScrapeResult> {
  const empty: ScrapeResult = {
    title: "",
    metaDescription: "",
    h1: "",
    priceHints: [],
    contentHash: "",
    wordCount: 0,
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(url, {
      headers: { "user-agent": UA, accept: "text/html" },
      signal: controller.signal,
      redirect: "follow",
    });
    if (!res.ok) return { ...empty, error: `HTTP ${res.status}` };
    const html = await res.text();
    const $ = cheerio.load(html);

    // Strip scripts/styles before reading text.
    $("script, style, noscript").remove();
    const bodyText = $("body").text().replace(/\s+/g, " ").trim();

    const title = $("title").first().text().trim();
    const metaDescription =
      $('meta[name="description"]').attr("content")?.trim() ??
      $('meta[property="og:description"]').attr("content")?.trim() ??
      "";
    const h1 = $("h1").first().text().replace(/\s+/g, " ").trim();
    const priceHints = extractPriceHints(bodyText);
    const wordCount = bodyText ? bodyText.split(" ").length : 0;
    const contentHash = createHash("sha256").update(bodyText).digest("hex").slice(0, 16);

    return { title, metaDescription, h1, priceHints, contentHash, wordCount };
  } catch (err) {
    const msg = (err as Error).name === "AbortError" ? "timeout" : (err as Error).message;
    return { ...empty, error: msg };
  } finally {
    clearTimeout(timer);
  }
}
