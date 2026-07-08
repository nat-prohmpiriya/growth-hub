import { Schema, model, models, Types, type Model } from "mongoose";

export type ContentStatus = "draft" | "review" | "published";

export interface ContentDoc {
  productId: Types.ObjectId;
  keywordIds: Types.ObjectId[];
  title: string;
  brief: string;
  body: string;
  status: ContentStatus;
  publishedUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

const contentSchema = new Schema<ContentDoc>(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true, index: true },
    keywordIds: [{ type: Schema.Types.ObjectId, ref: "Keyword" }],
    title: { type: String, required: true },
    brief: { type: String, default: "" },
    body: { type: String, default: "" },
    status: {
      type: String,
      enum: ["draft", "review", "published"],
      default: "draft",
      index: true,
    },
    publishedUrl: { type: String },
  },
  { timestamps: true, collection: "contents" },
);

export const ContentModel: Model<ContentDoc> =
  (models.Content as Model<ContentDoc>) || model<ContentDoc>("Content", contentSchema);
