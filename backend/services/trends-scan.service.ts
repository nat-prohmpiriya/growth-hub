/**
 * Trends scan — for each active product, fetch Google Trends for its trendTerms,
 * upsert snapshots, and alert Discord with terms that are rising. Runs from the
 * dashboard "Scan now" button or a cron POST.
 *
 * Terms are fetched sequentially with a small delay — hammering the unofficial
 * endpoint in parallel is the fastest way to get rate-limited/blocked.
 */

import { fetchTermTrend } from "@/backend/lib/trends";
import { sendDiscord } from "@/backend/lib/discord";
import { productRepository } from "@/backend/repositories/product.repository";
import { trendRepository } from "@/backend/repositories/trend.repository";
import { logger } from "@/backend/lib/logger";
import type { Product } from "@/shared/types/product";

const GEO = "TH";

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

export interface ProductTrendResult {
  product: string;
  terms: number;
  ok: number;
  failed: number;
  rising: { term: string; interestScore: number; risingQueries: string[] }[];
  note?: string;
}

async function scanProduct(product: Product, capturedAt: Date): Promise<ProductTrendResult> {
  const terms = product.trendTerms ?? [];
  if (terms.length === 0) {
    return { product: product.name, terms: 0, ok: 0, failed: 0, rising: [], note: "no trendTerms set" };
  }

  let ok = 0;
  let failed = 0;
  const rising: ProductTrendResult["rising"] = [];

  for (const term of terms) {
    const t = await fetchTermTrend(term, GEO);
    if (t.ok) {
      ok++;
      await trendRepository.upsertTerm(product._id, GEO, t, capturedAt);
      if (t.direction === "rising" || t.risingQueries.length > 0) {
        rising.push({ term: t.term, interestScore: t.interestScore, risingQueries: t.risingQueries });
      }
    } else {
      failed++;
      logger.warn({ product: product.key, term, err: t.error }, "trend term failed");
    }
    await sleep(1200); // be gentle with the unofficial endpoint
  }

  if (product.channels?.discordWebhook && rising.length > 0) {
    const lines = rising
      .slice(0, 5)
      .map((r) => `• **${r.term}** (${r.interestScore}) — ${r.risingQueries.slice(0, 3).join(", ") || "—"}`);
    await sendDiscord(
      product.channels.discordWebhook,
      `🔥 **${product.name}** rising on Google Trends (TH)\n${lines.join("\n")}`,
    );
  }

  return { product: product.name, terms: terms.length, ok, failed, rising };
}

export async function runTrendsScan(productId?: string): Promise<ProductTrendResult[]> {
  const all = await productRepository.list();
  const targets = all.filter((p) => p.active && (!productId || p._id === productId));
  const capturedAt = new Date();
  const results: ProductTrendResult[] = [];
  for (const p of targets) {
    results.push(await scanProduct(p, capturedAt));
  }
  return results;
}
