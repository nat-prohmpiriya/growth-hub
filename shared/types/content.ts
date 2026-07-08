export type ContentStatus = "draft" | "review" | "published";

export interface Content {
  _id: string;
  productId: string;
  title: string;
  /** Meta description / summary. */
  brief: string;
  /** Article body (markdown). */
  body: string;
  status: ContentStatus;
  publishedUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContentInput {
  productId: string;
  title: string;
  brief: string;
  body: string;
  status?: ContentStatus;
  publishedUrl?: string;
}
