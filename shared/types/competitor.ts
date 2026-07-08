export interface Competitor {
  _id: string;
  productId: string;
  name: string;
  url: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CompetitorSnapshot {
  _id: string;
  competitorId: string;
  title: string;
  metaDescription: string;
  h1: string;
  priceHints: string[];
  contentHash: string;
  wordCount: number;
  /** True if something changed vs the previous snapshot. */
  changed: boolean;
  /** Which fields changed (e.g. ["title", "price"]). */
  changes: string[];
  /** Set when the scrape itself failed. */
  error?: string;
  capturedAt: string;
}

/** A competitor plus its most recent snapshot (for list views). */
export interface CompetitorWithLatest extends Competitor {
  latest?: CompetitorSnapshot;
}
