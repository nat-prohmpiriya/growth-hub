import { Types } from "mongoose";
import { connectDB } from "@/backend/db/connection";
import { KeywordModel, type KeywordDoc } from "@/backend/models/keyword.model";
import type { Keyword, KeywordSource, KeywordStatus } from "@/shared/types/keyword";
import { opportunityScore } from "@/shared/lib/opportunity";
import type { GscRow } from "@/backend/lib/gsc";

/** Keyword enriched with a computed opportunity score (not stored). */
export interface ScoredKeyword extends Keyword {
  opportunity: number;
}

function toKeyword(doc: KeywordDoc & { _id: unknown }): ScoredKeyword {
  const base: Keyword = {
    _id: String(doc._id),
    productId: String(doc.productId),
    query: doc.query,
    source: doc.source,
    impressions: doc.impressions,
    clicks: doc.clicks,
    position: doc.position,
    ctr: doc.ctr,
    status: doc.status,
    capturedAt: doc.capturedAt?.toISOString?.() ?? "",
    createdAt: doc.createdAt?.toISOString?.() ?? "",
    updatedAt: doc.updatedAt?.toISOString?.() ?? "",
  };
  return { ...base, opportunity: opportunityScore(base) };
}

export const keywordRepository = {
  /**
   * Upsert a batch of GSC rows for a product. One row per (product, query, gsc)
   * — the latest snapshot overwrites the metrics, so the collection never
   * accumulates duplicate history rows.
   */
  async upsertGscRows(
    productId: string,
    rows: GscRow[],
    capturedAt: Date,
  ): Promise<number> {
    await connectDB();
    if (rows.length === 0) return 0;
    const pid = new Types.ObjectId(productId);
    const ops = rows.map((r) => ({
      updateOne: {
        filter: { productId: pid, query: r.query, source: "gsc" as KeywordSource },
        update: {
          $set: {
            impressions: r.impressions,
            clicks: r.clicks,
            position: r.position,
            ctr: r.ctr,
            capturedAt,
          },
          $setOnInsert: { status: "new" as KeywordStatus },
        },
        upsert: true,
      },
    }));
    const res = await KeywordModel.bulkWrite(ops, { ordered: false });
    return (res.upsertedCount ?? 0) + (res.modifiedCount ?? 0);
  },

  async listByProduct(
    productId: string,
    opts: { status?: KeywordStatus; limit?: number } = {},
  ): Promise<ScoredKeyword[]> {
    await connectDB();
    const filter: Record<string, unknown> = { productId: new Types.ObjectId(productId) };
    if (opts.status) filter.status = opts.status;
    const docs = await KeywordModel.find(filter)
      .sort({ impressions: -1 })
      .limit(opts.limit ?? 500)
      .lean();
    const scored = docs.map((d) => toKeyword(d as KeywordDoc & { _id: unknown }));
    // Sort by opportunity desc for the radar view.
    return scored.sort((a, b) => b.opportunity - a.opportunity);
  },

  async updateStatus(id: string, status: KeywordStatus): Promise<boolean> {
    await connectDB();
    const res = await KeywordModel.findByIdAndUpdate(id, { status });
    return res != null;
  },
};
