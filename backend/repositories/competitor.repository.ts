import { Types } from "mongoose";
import { connectDB } from "@/backend/db/connection";
import { CompetitorModel, type CompetitorDoc } from "@/backend/models/competitor.model";
import {
  CompetitorSnapshotModel,
  type CompetitorSnapshotDoc,
} from "@/backend/models/competitor-snapshot.model";
import type {
  Competitor,
  CompetitorSnapshot,
  CompetitorWithLatest,
} from "@/shared/types/competitor";

function toCompetitor(doc: CompetitorDoc & { _id: unknown }): Competitor {
  return {
    _id: String(doc._id),
    productId: String(doc.productId),
    name: doc.name,
    url: doc.url,
    active: doc.active,
    createdAt: doc.createdAt?.toISOString?.() ?? "",
    updatedAt: doc.updatedAt?.toISOString?.() ?? "",
  };
}

function toSnapshot(doc: CompetitorSnapshotDoc & { _id: unknown }): CompetitorSnapshot {
  return {
    _id: String(doc._id),
    competitorId: String(doc.competitorId),
    title: doc.title,
    metaDescription: doc.metaDescription,
    h1: doc.h1,
    priceHints: doc.priceHints ?? [],
    contentHash: doc.contentHash,
    wordCount: doc.wordCount,
    changed: doc.changed,
    changes: doc.changes ?? [],
    error: doc.error,
    capturedAt: doc.capturedAt?.toISOString?.() ?? "",
  };
}

export const competitorRepository = {
  async create(input: { productId: string; name: string; url: string }): Promise<Competitor> {
    await connectDB();
    const doc = await CompetitorModel.create({
      productId: new Types.ObjectId(input.productId),
      name: input.name,
      url: input.url,
    });
    return toCompetitor(doc.toObject() as CompetitorDoc & { _id: unknown });
  },

  async listByProduct(productId: string): Promise<CompetitorWithLatest[]> {
    await connectDB();
    const comps = await CompetitorModel.find({ productId: new Types.ObjectId(productId) })
      .sort({ createdAt: 1 })
      .lean();

    // Latest snapshot per competitor.
    const result: CompetitorWithLatest[] = [];
    for (const c of comps) {
      const latest = await CompetitorSnapshotModel.find({ competitorId: c._id })
        .sort({ capturedAt: -1 })
        .limit(1)
        .lean();
      result.push({
        ...toCompetitor(c as CompetitorDoc & { _id: unknown }),
        latest: latest[0]
          ? toSnapshot(latest[0] as CompetitorSnapshotDoc & { _id: unknown })
          : undefined,
      });
    }
    return result;
  },

  async listActive(productId?: string): Promise<Competitor[]> {
    await connectDB();
    const filter: Record<string, unknown> = { active: true };
    if (productId) filter.productId = new Types.ObjectId(productId);
    const docs = await CompetitorModel.find(filter).lean();
    return docs.map((d) => toCompetitor(d as CompetitorDoc & { _id: unknown }));
  },

  async remove(id: string): Promise<boolean> {
    await connectDB();
    const res = await CompetitorModel.findByIdAndDelete(id);
    if (res) await CompetitorSnapshotModel.deleteMany({ competitorId: new Types.ObjectId(id) });
    return res != null;
  },

  async latestSnapshot(competitorId: string): Promise<CompetitorSnapshot | null> {
    await connectDB();
    const docs = await CompetitorSnapshotModel.find({
      competitorId: new Types.ObjectId(competitorId),
    })
      .sort({ capturedAt: -1 })
      .limit(1)
      .lean();
    return docs[0] ? toSnapshot(docs[0] as CompetitorSnapshotDoc & { _id: unknown }) : null;
  },

  async listSnapshots(competitorId: string, limit = 20): Promise<CompetitorSnapshot[]> {
    await connectDB();
    const docs = await CompetitorSnapshotModel.find({
      competitorId: new Types.ObjectId(competitorId),
    })
      .sort({ capturedAt: -1 })
      .limit(limit)
      .lean();
    return docs.map((d) => toSnapshot(d as CompetitorSnapshotDoc & { _id: unknown }));
  },

  async addSnapshot(
    competitorId: string,
    snap: Omit<CompetitorSnapshot, "_id" | "competitorId" | "capturedAt">,
    capturedAt: Date,
  ): Promise<void> {
    await connectDB();
    await CompetitorSnapshotModel.create({
      competitorId: new Types.ObjectId(competitorId),
      ...snap,
      capturedAt,
    });
  },
};
