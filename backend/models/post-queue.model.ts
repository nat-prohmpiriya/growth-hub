import { Schema, model, models, Types, type Model } from "mongoose";

export type PostChannel = "fb" | "line" | "discord";
export type PostStatus = "queued" | "sent" | "failed";

export interface PostQueueDoc {
  productId: Types.ObjectId;
  contentId: Types.ObjectId;
  channel: PostChannel;
  scheduledAt: Date;
  status: PostStatus;
  result?: string;
  createdAt: Date;
  updatedAt: Date;
}

const postQueueSchema = new Schema<PostQueueDoc>(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true, index: true },
    contentId: { type: Schema.Types.ObjectId, ref: "Content", required: true },
    channel: { type: String, enum: ["fb", "line", "discord"], required: true },
    scheduledAt: { type: Date, required: true, index: true },
    status: {
      type: String,
      enum: ["queued", "sent", "failed"],
      default: "queued",
      index: true,
    },
    result: { type: String },
  },
  { timestamps: true, collection: "post_queue" },
);

export const PostQueueModel: Model<PostQueueDoc> =
  (models.PostQueue as Model<PostQueueDoc>) ||
  model<PostQueueDoc>("PostQueue", postQueueSchema);
