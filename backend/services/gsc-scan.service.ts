/**
 * GSC scan job — for each active product, pull the last 28 days of Search
 * Analytics, upsert keywords, and (optionally) alert Discord with the top
 * opportunities. Runs from the dashboard "Scan now" button or a cron POST.
 */

import { fetchSearchAnalytics } from "@/backend/lib/gsc";
import { sendDiscord } from "@/backend/lib/discord";
import { productRepository } from "@/backend/repositories/product.repository";
import { keywordRepository } from "@/backend/repositories/keyword.repository";
import { opportunityScore } from "@/shared/lib/opportunity";
import { logger } from "@/backend/lib/logger";
import type { Product } from "@/shared/types/product";

/** GSC data lags ~2–3 days; end the window 3 days back to avoid empty rows. */
function dateWindow(days = 28): { startDate: string; endDate: string } {
  const end = new Date();
  end.setUTCDate(end.getUTCDate() - 3);
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - days);
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  return { startDate: fmt(start), endDate: fmt(end) };
}

export interface ProductScanResult {
  product: string;
  rows: number;
  upserted: number;
  topOpportunities: { query: string; impressions: number; position: number; score: number }[];
  error?: string;
}

async function scanProduct(product: Product, capturedAt: Date): Promise<ProductScanResult> {
  const { startDate, endDate } = dateWindow();
  try {
    const rows = await fetchSearchAnalytics(product.siteUrl, startDate, endDate);
    const upserted = await keywordRepository.upsertGscRows(product._id, rows, capturedAt);

    const top = rows
      .map((r) => ({
        query: r.query,
        impressions: r.impressions,
        position: Math.round(r.position * 10) / 10,
        score: opportunityScore(r),
      }))
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);

    if (product.channels?.discordWebhook && top.length > 0) {
      const lines = top
        .slice(0, 5)
        .map((t, i) => `${i + 1}. \`${t.query}\` — ${t.impressions} impr, pos ${t.position}`);
      await sendDiscord(
        product.channels.discordWebhook,
        `📈 **${product.name}** keyword opportunities (${startDate}→${endDate})\n${lines.join("\n")}`,
      );
    }

    return { product: product.name, rows: rows.length, upserted, topOpportunities: top };
  } catch (err) {
    const msg = (err as Error).message;
    logger.error({ product: product.key, err: msg }, "gsc scan failed for product");
    return { product: product.name, rows: 0, upserted: 0, topOpportunities: [], error: msg };
  }
}

/** Scan all active products (or a single one if productId given). */
export async function runGscScan(productId?: string): Promise<ProductScanResult[]> {
  const all = await productRepository.list();
  const targets = all.filter((p) => p.active && (!productId || p._id === productId));
  const capturedAt = new Date();
  const results: ProductScanResult[] = [];
  for (const p of targets) {
    results.push(await scanProduct(p, capturedAt));
  }
  return results;
}
