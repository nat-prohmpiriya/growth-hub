import { Schema, model, models, Types, type Model } from "mongoose";

export type TrendDirection = "rising" | "flat" | "falling";

export interface TrendDoc {
  productId: Types.ObjectId;
  term: string;
  geo: string;
  /** Latest Google Trends interest score 0..100. */
  interestScore: number;
  /** Direction over the window (second half vs first half). */
  direction: TrendDirection;
  /** Related queries that are breaking out (content ideas). */
  risingQueries: string[];
  /** Established top related queries. */
  topQueries: string[];
  capturedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const trendSchema = new Schema<TrendDoc>(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true, index: true },
    term: { type: String, required: true },
    geo: { type: String, default: "TH" },
    interestScore: { type: Number, default: 0 },
    direction: { type: String, enum: ["rising", "flat", "falling"], default: "flat" },
    risingQueries: [{ type: String }],
    topQueries: [{ type: String }],
    capturedAt: { type: Date, required: true },
  },
  { timestamps: true, collection: "trends" },
);

// One row per product+term (latest snapshot upserted).
trendSchema.index({ productId: 1, term: 1 }, { unique: true });

export const TrendModel: Model<TrendDoc> =
  (models.Trend as Model<TrendDoc>) || model<TrendDoc>("Trend", trendSchema);
