/**
 * Publish queue runner — find due queue items, send each to its channel, and
 * mark sent/failed. Called by the "Run due now" button or the SG2 cron.
 */

import { Types } from "mongoose";
import { postQueueRepository } from "@/backend/repositories/post-queue.repository";
import { productRepository } from "@/backend/repositories/product.repository";
import { ContentModel } from "@/backend/models/content.model";
import { connectDB } from "@/backend/db/connection";
import { publish } from "@/backend/lib/publishers";
import { logger } from "@/backend/lib/logger";
import type { Content } from "@/shared/types/content";

export interface PublishRunResult {
  processed: number;
  sent: number;
  failed: number;
  items: { title: string; channel: string; ok: boolean; result: string }[];
}

async function loadContent(id: Types.ObjectId): Promise<Content | null> {
  await connectDB();
  const doc = await ContentModel.findById(id).lean();
  if (!doc) return null;
  return {
    _id: String(doc._id),
    productId: String(doc.productId),
    title: doc.title,
    brief: doc.brief,
    body: doc.body,
    status: doc.status,
    publishedUrl: doc.publishedUrl,
    createdAt: "",
    updatedAt: "",
  };
}

export async function runPublishQueue(now = new Date()): Promise<PublishRunResult> {
  const due = await postQueueRepository.due(now);
  const items: PublishRunResult["items"] = [];
  let sent = 0;
  let failed = 0;

  for (const item of due) {
    const [product, content] = await Promise.all([
      productRepository.getById(String(item.productId)),
      loadContent(item.contentId),
    ]);
    if (!product || !content) {
      failed++;
      await postQueueRepository.setStatus(String(item._id), "failed", "product or content missing");
      items.push({ title: "—", channel: item.channel, ok: false, result: "missing product/content" });
      continue;
    }

    const r = await publish(item.channel, product, content);
    await postQueueRepository.setStatus(String(item._id), r.ok ? "sent" : "failed", r.result);
    if (r.ok) sent++;
    else failed++;
    items.push({ title: content.title, channel: item.channel, ok: r.ok, result: r.result });
  }

  logger.info({ processed: due.length, sent, failed }, "publish queue run done");
  return { processed: due.length, sent, failed, items };
}
