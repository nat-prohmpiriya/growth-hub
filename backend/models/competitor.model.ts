import { Schema, model, models, Types, type Model } from "mongoose";

export interface CompetitorDoc {
  productId: Types.ObjectId;
  name: string;
  url: string;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const competitorSchema = new Schema<CompetitorDoc>(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true, index: true },
    name: { type: String, required: true },
    url: { type: String, required: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true, collection: "competitors" },
);

export const CompetitorModel: Model<CompetitorDoc> =
  (models.Competitor as Model<CompetitorDoc>) ||
  model<CompetitorDoc>("Competitor", competitorSchema);
