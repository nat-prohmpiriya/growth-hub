import { Schema, model, models, Types, type Model } from "mongoose";
import type { KeywordSource, KeywordStatus } from "@/shared/types/keyword";

export interface KeywordDoc {
  productId: Types.ObjectId;
  query: string;
  source: KeywordSource;
  impressions: number;
  clicks: number;
  position: number;
  ctr: number;
  status: KeywordStatus;
  capturedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const keywordSchema = new Schema<KeywordDoc>(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true, index: true },
    query: { type: String, required: true },
    source: { type: String, enum: ["gsc", "trends"], required: true },
    impressions: { type: Number, default: 0 },
    clicks: { type: Number, default: 0 },
    position: { type: Number, default: 0 },
    ctr: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["new", "watching", "targeted", "done"],
      default: "new",
      index: true,
    },
    capturedAt: { type: Date, required: true },
  },
  { timestamps: true, collection: "keywords" },
);

// One row per product+query+source+capture-day is handled at ingest time (Phase 1).
keywordSchema.index({ productId: 1, query: 1, source: 1, capturedAt: 1 });

export const KeywordModel: Model<KeywordDoc> =
  (models.Keyword as Model<KeywordDoc>) || model<KeywordDoc>("Keyword", keywordSchema);
