import { Types } from "mongoose";
import { connectDB } from "@/backend/db/connection";
import { TrendModel, type TrendDoc } from "@/backend/models/trend.model";
import type { TermTrend } from "@/backend/lib/trends";

export interface TrendView {
  _id: string;
  productId: string;
  term: string;
  geo: string;
  interestScore: number;
  direction: TrendDoc["direction"];
  risingQueries: string[];
  topQueries: string[];
  capturedAt: string;
}

function toView(doc: TrendDoc & { _id: unknown }): TrendView {
  return {
    _id: String(doc._id),
    productId: String(doc.productId),
    term: doc.term,
    geo: doc.geo,
    interestScore: doc.interestScore,
    direction: doc.direction,
    risingQueries: doc.risingQueries ?? [],
    topQueries: doc.topQueries ?? [],
    capturedAt: doc.capturedAt?.toISOString?.() ?? "",
  };
}

export const trendRepository = {
  /** Upsert one term's snapshot for a product (one row per product+term). */
  async upsertTerm(
    productId: string,
    geo: string,
    t: TermTrend,
    capturedAt: Date,
  ): Promise<void> {
    await connectDB();
    await TrendModel.updateOne(
      { productId: new Types.ObjectId(productId), term: t.term },
      {
        $set: {
          geo,
          interestScore: t.interestScore,
          direction: t.direction,
          risingQueries: t.risingQueries,
          topQueries: t.topQueries,
          capturedAt,
        },
      },
      { upsert: true },
    );
  },

  async listByProduct(productId: string): Promise<TrendView[]> {
    await connectDB();
    const docs = await TrendModel.find({ productId: new Types.ObjectId(productId) })
      .sort({ interestScore: -1 })
      .lean();
    return docs.map((d) => toView(d as TrendDoc & { _id: unknown }));
  },
};
