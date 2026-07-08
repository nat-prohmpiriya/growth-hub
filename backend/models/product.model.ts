import { Schema, model, models, type Model } from "mongoose";
import type { ProductChannels } from "@/shared/types/product";

export interface ProductDoc {
  key: string;
  name: string;
  domain: string;
  siteUrl: string;
  channels: ProductChannels;
  trendTerms: string[];
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const channelsSchema = new Schema<ProductChannels>(
  {
    fb: { type: String },
    line: { type: String },
    discordWebhook: { type: String },
  },
  { _id: false },
);

const productSchema = new Schema<ProductDoc>(
  {
    key: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    domain: { type: String, required: true },
    siteUrl: { type: String, required: true },
    channels: { type: channelsSchema, default: {} },
    trendTerms: { type: [String], default: [] },
    active: { type: Boolean, default: true },
  },
  { timestamps: true, collection: "products" },
);

export const ProductModel: Model<ProductDoc> =
  (models.Product as Model<ProductDoc>) || model<ProductDoc>("Product", productSchema);
