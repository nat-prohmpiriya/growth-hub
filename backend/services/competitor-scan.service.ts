/**
 * Competitor scan — scrape each competitor page, diff against the previous
 * snapshot, store the new snapshot (flagged if changed), and alert Discord when
 * a competitor changes their title / headline / price / page content.
 */

import { scrapePage } from "@/backend/lib/scrape";
import { sendDiscord } from "@/backend/lib/discord";
import { competitorRepository } from "@/backend/repositories/competitor.repository";
import { productRepository } from "@/backend/repositories/product.repository";
import { logger } from "@/backend/lib/logger";
import type { CompetitorSnapshot } from "@/shared/types/competitor";

function diff(prev: CompetitorSnapshot | null, next: { title: string; h1: string; contentHash: string; priceHints: string[] }): string[] {
  if (!prev) return []; // first snapshot = baseline, not a "change"
  const changes: string[] = [];
  if (prev.title !== next.title) changes.push("title");
  if (prev.h1 !== next.h1) changes.push("headline");
  if (prev.priceHints.join("|") !== next.priceHints.join("|")) changes.push("price");
  if (prev.contentHash !== next.contentHash) changes.push("content");
  return changes;
}

export interface CompetitorScanResult {
  competitor: string;
  ok: boolean;
  changed: boolean;
  changes: string[];
  error?: string;
}

export async function runCompetitorScan(productId?: string): Promise<CompetitorScanResult[]> {
  const competitors = await competitorRepository.listActive(productId);
  const capturedAt = new Date();
  const results: CompetitorScanResult[] = [];

  // Cache product webhooks so we don't refetch per competitor.
  const webhookCache = new Map<string, string | undefined>();

  for (const c of competitors) {
    const scraped = await scrapePage(c.url);
    const prev = await competitorRepository.latestSnapshot(c._id);

    if (scraped.error) {
      await competitorRepository.addSnapshot(
        c._id,
        {
          title: scraped.title,
          metaDescription: scraped.metaDescription,
          h1: scraped.h1,
          priceHints: scraped.priceHints,
          contentHash: scraped.contentHash,
          wordCount: scraped.wordCount,
          changed: false,
          changes: [],
          error: scraped.error,
        },
        capturedAt,
      );
      results.push({ competitor: c.name, ok: false, changed: false, changes: [], error: scraped.error });
      continue;
    }

    const changes = diff(prev, scraped);
    const changed = changes.length > 0;

    await competitorRepository.addSnapshot(
      c._id,
      {
        title: scraped.title,
        metaDescription: scraped.metaDescription,
        h1: scraped.h1,
        priceHints: scraped.priceHints,
        contentHash: scraped.contentHash,
        wordCount: scraped.wordCount,
        changed,
        changes,
      },
      capturedAt,
    );

    if (changed) {
      if (!webhookCache.has(c.productId)) {
        const product = await productRepository.getById(c.productId);
        webhookCache.set(c.productId, product?.channels?.discordWebhook);
      }
      const webhook = webhookCache.get(c.productId);
      await sendDiscord(
        webhook,
        `👀 **${c.name}** changed: ${changes.join(", ")}\n${c.url}` +
          (changes.includes("price") ? `\nprices now: ${scraped.priceHints.join(", ") || "—"}` : ""),
      );
    }

    results.push({ competitor: c.name, ok: true, changed, changes });
  }

  logger.info({ scanned: results.length }, "competitor scan done");
  return results;
}
