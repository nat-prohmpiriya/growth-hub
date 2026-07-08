import { Types } from "mongoose";
import { connectDB } from "@/backend/db/connection";
import { PostQueueModel, type PostQueueDoc, type PostChannel, type PostStatus } from "@/backend/models/post-queue.model";
import { ContentModel } from "@/backend/models/content.model";

export interface QueueItemView {
  _id: string;
  productId: string;
  contentId: string;
  contentTitle: string;
  channel: PostChannel;
  scheduledAt: string;
  status: PostStatus;
  result?: string;
}

function toView(doc: PostQueueDoc & { _id: unknown }, title: string): QueueItemView {
  return {
    _id: String(doc._id),
    productId: String(doc.productId),
    contentId: String(doc.contentId),
    contentTitle: title,
    channel: doc.channel,
    scheduledAt: doc.scheduledAt?.toISOString?.() ?? "",
    status: doc.status,
    result: doc.result,
  };
}

export const postQueueRepository = {
  async add(input: {
    productId: string;
    contentId: string;
    channel: PostChannel;
    scheduledAt: Date;
  }): Promise<QueueItemView> {
    await connectDB();
    const doc = await PostQueueModel.create({
      productId: new Types.ObjectId(input.productId),
      contentId: new Types.ObjectId(input.contentId),
      channel: input.channel,
      scheduledAt: input.scheduledAt,
      status: "queued",
    });
    const content = await ContentModel.findById(input.contentId).lean();
    return toView(doc.toObject() as PostQueueDoc & { _id: unknown }, content?.title ?? "—");
  },

  async listByProduct(productId: string): Promise<QueueItemView[]> {
    await connectDB();
    const docs = await PostQueueModel.find({ productId: new Types.ObjectId(productId) })
      .sort({ scheduledAt: -1 })
      .lean();
    const ids = docs.map((d) => d.contentId);
    const contents = await ContentModel.find({ _id: { $in: ids } }, { title: 1 }).lean();
    const titleById = new Map(contents.map((c) => [String(c._id), c.title]));
    return docs.map((d) =>
      toView(d as PostQueueDoc & { _id: unknown }, titleById.get(String(d.contentId)) ?? "—"),
    );
  },

  /** Items whose scheduled time has arrived and are still queued. */
  async due(now: Date): Promise<(PostQueueDoc & { _id: Types.ObjectId })[]> {
    await connectDB();
    return PostQueueModel.find({
      status: "queued",
      scheduledAt: { $lte: now },
    }).lean() as unknown as (PostQueueDoc & { _id: Types.ObjectId })[];
  },

  async setStatus(id: string, status: PostStatus, result?: string): Promise<void> {
    await connectDB();
    await PostQueueModel.findByIdAndUpdate(id, { status, result });
  },

  async remove(id: string): Promise<boolean> {
    await connectDB();
    const res = await PostQueueModel.findByIdAndDelete(id);
    return res != null;
  },
};
