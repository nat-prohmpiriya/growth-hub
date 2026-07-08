import { Schema, model, models, Types, type Model } from "mongoose";

export type JobStatus = "running" | "ok" | "failed";

/** Audit log for cron/background jobs (GSC scan, trends fetch, ...). */
export interface JobRunDoc {
  job: string;
  productId?: Types.ObjectId;
  status: JobStatus;
  summary: string;
  startedAt: Date;
  finishedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const jobRunSchema = new Schema<JobRunDoc>(
  {
    job: { type: String, required: true, index: true },
    productId: { type: Schema.Types.ObjectId, ref: "Product" },
    status: { type: String, enum: ["running", "ok", "failed"], default: "running" },
    summary: { type: String, default: "" },
    startedAt: { type: Date, required: true },
    finishedAt: { type: Date },
  },
  { timestamps: true, collection: "job_runs" },
);

export const JobRunModel: Model<JobRunDoc> =
  (models.JobRun as Model<JobRunDoc>) || model<JobRunDoc>("JobRun", jobRunSchema);
