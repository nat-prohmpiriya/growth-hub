import { Types } from "mongoose";
import { connectDB } from "@/backend/db/connection";
import { ContentModel, type ContentDoc } from "@/backend/models/content.model";
import type { Content, ContentInput, ContentStatus } from "@/shared/types/content";

function toContent(doc: ContentDoc & { _id: unknown }): Content {
  return {
    _id: String(doc._id),
    productId: String(doc.productId),
    title: doc.title,
    brief: doc.brief,
    body: doc.body,
    status: doc.status,
    publishedUrl: doc.publishedUrl,
    createdAt: doc.createdAt?.toISOString?.() ?? "",
    updatedAt: doc.updatedAt?.toISOString?.() ?? "",
  };
}

export const contentRepository = {
  async listByProduct(productId: string): Promise<Content[]> {
    await connectDB();
    const docs = await ContentModel.find({ productId: new Types.ObjectId(productId) })
      .sort({ updatedAt: -1 })
      .lean();
    return docs.map((d) => toContent(d as ContentDoc & { _id: unknown }));
  },

  async create(input: ContentInput): Promise<Content> {
    await connectDB();
    const doc = await ContentModel.create({
      productId: new Types.ObjectId(input.productId),
      title: input.title,
      brief: input.brief,
      body: input.body,
      status: input.status ?? "draft",
      publishedUrl: input.publishedUrl,
    });
    return toContent(doc.toObject() as ContentDoc & { _id: unknown });
  },

  async update(
    id: string,
    patch: Partial<Omit<ContentInput, "productId">>,
  ): Promise<Content | null> {
    await connectDB();
    const doc = await ContentModel.findByIdAndUpdate(id, patch, { new: true }).lean();
    return doc ? toContent(doc as ContentDoc & { _id: unknown }) : null;
  },

  async setStatus(id: string, status: ContentStatus, publishedUrl?: string): Promise<Content | null> {
    await connectDB();
    const patch: Record<string, unknown> = { status };
    if (publishedUrl !== undefined) patch.publishedUrl = publishedUrl;
    const doc = await ContentModel.findByIdAndUpdate(id, patch, { new: true }).lean();
    return doc ? toContent(doc as ContentDoc & { _id: unknown }) : null;
  },

  async remove(id: string): Promise<boolean> {
    await connectDB();
    const res = await ContentModel.findByIdAndDelete(id);
    return res != null;
  },
};
