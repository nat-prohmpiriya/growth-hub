import { Schema, model, models, Types, type Model } from "mongoose";

export interface CompetitorSnapshotDoc {
  competitorId: Types.ObjectId;
  title: string;
  metaDescription: string;
  h1: string;
  priceHints: string[];
  contentHash: string;
  wordCount: number;
  changed: boolean;
  changes: string[];
  error?: string;
  capturedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const snapshotSchema = new Schema<CompetitorSnapshotDoc>(
  {
    competitorId: { type: Schema.Types.ObjectId, ref: "Competitor", required: true, index: true },
    title: { type: String, default: "" },
    metaDescription: { type: String, default: "" },
    h1: { type: String, default: "" },
    priceHints: [{ type: String }],
    contentHash: { type: String, default: "" },
    wordCount: { type: Number, default: 0 },
    changed: { type: Boolean, default: false },
    changes: [{ type: String }],
    error: { type: String },
    capturedAt: { type: Date, required: true },
  },
  { timestamps: true, collection: "competitor_snapshots" },
);

snapshotSchema.index({ competitorId: 1, capturedAt: -1 });

export const CompetitorSnapshotModel: Model<CompetitorSnapshotDoc> =
  (models.CompetitorSnapshot as Model<CompetitorSnapshotDoc>) ||
  model<CompetitorSnapshotDoc>("CompetitorSnapshot", snapshotSchema);
