/**
 * Overview stats — per-product roll-up for the dashboard home.
 * Counts across keywords / content / queue / trends so the Overview page shows
 * where each product stands without opening every tab.
 */

import { Types } from "mongoose";
import { connectDB } from "@/backend/db/connection";
import { productRepository } from "@/backend/repositories/product.repository";
import { KeywordModel } from "@/backend/models/keyword.model";
import { ContentModel } from "@/backend/models/content.model";
import { PostQueueModel } from "@/backend/models/post-queue.model";
import { TrendModel } from "@/backend/models/trend.model";
import { opportunityScore } from "@/shared/lib/opportunity";

export interface ProductOverview {
  productId: string;
  key: string;
  name: string;
  domain: string;
  active: boolean;
  keywords: { total: number; topOpportunity: number };
  content: { draft: number; review: number; published: number };
  queuePending: number;
  trends: { terms: number; rising: number };
}

async function statsFor(productId: string): Promise<Omit<ProductOverview, "productId" | "key" | "name" | "domain" | "active">> {
  const pid = new Types.ObjectId(productId);

  const [kwDocs, contentAgg, queuePending, trendDocs] = await Promise.all([
    KeywordModel.find({ productId: pid }, { impressions: 1, position: 1 }).lean(),
    ContentModel.aggregate<{ _id: string; n: number }>([
      { $match: { productId: pid } },
      { $group: { _id: "$status", n: { $sum: 1 } } },
    ]),
    PostQueueModel.countDocuments({ productId: pid, status: "queued" }),
    TrendModel.find({ productId: pid }, { direction: 1, risingQueries: 1 }).lean(),
  ]);

  const topOpportunity = kwDocs.reduce((max, k) => {
    const s = opportunityScore({ impressions: k.impressions ?? 0, position: k.position ?? 0 });
    return s > max ? s : max;
  }, 0);

  const content = { draft: 0, review: 0, published: 0 };
  for (const row of contentAgg) {
    if (row._id in content) content[row._id as keyof typeof content] = row.n;
  }

  const rising = trendDocs.filter(
    (t) => t.direction === "rising" || (t.risingQueries?.length ?? 0) > 0,
  ).length;

  return {
    keywords: { total: kwDocs.length, topOpportunity },
    content,
    queuePending,
    trends: { terms: trendDocs.length, rising },
  };
}

export async function getOverview(): Promise<ProductOverview[]> {
  await connectDB();
  const products = await productRepository.list();
  return Promise.all(
    products.map(async (p) => ({
      productId: p._id,
      key: p.key,
      name: p.name,
      domain: p.domain,
      active: p.active,
      ...(await statsFor(p._id)),
    })),
  );
}
