/** A keyword/query observation, scoped to a product. Filled in Phase 1 (GSC) / Phase 2 (Trends). */

export type KeywordSource = "gsc" | "trends";

/**
 * new      — just ingested, not looked at
 * watching — flagged as interesting, monitoring
 * targeted — content is being / has been written for it
 * done      — content published, ranking achieved
 */
export type KeywordStatus = "new" | "watching" | "targeted" | "done";

export interface Keyword {
  _id: string;
  productId: string;
  query: string;
  source: KeywordSource;
  impressions: number;
  clicks: number;
  /** Average position in search results (lower = better). */
  position: number;
  /** Click-through rate 0..1. */
  ctr: number;
  status: KeywordStatus;
  capturedAt: string;
  createdAt: string;
  updatedAt: string;
}
