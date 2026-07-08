/**
 * Product = a marketed product (MuBazi, TaleLingo, future ...).
 * Everything in growth-hub (keywords, content, trends) is scoped by productId,
 * so adding a new product is an insert — never a code change.
 */

export interface ProductChannels {
  /** Facebook Page id / access handle (used in Phase 4 distribute). */
  fb?: string;
  /** LINE OA channel id (used in Phase 4 distribute). */
  line?: string;
  /** Discord webhook URL for alerts (Phase 1). */
  discordWebhook?: string;
}

export interface Product {
  _id: string;
  /** Stable machine key, e.g. "mubazi" | "talelingo". Unique. */
  key: string;
  /** Display name, e.g. "MuBazi". */
  name: string;
  /** Public domain, e.g. "mubazi.com". */
  domain: string;
  /**
   * Google Search Console property.
   * Domain property form: "sc-domain:mubazi.com".
   * URL-prefix form: "https://mubazi.com/".
   */
  siteUrl: string;
  channels: ProductChannels;
  /** Seed terms tracked on Google Trends (Phase 2), e.g. ["ดูดวง","ปาจื้อ"]. */
  trendTerms: string[];
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Payload for create/update from the dashboard form. */
export interface ProductInput {
  key: string;
  name: string;
  domain: string;
  siteUrl: string;
  channels: ProductChannels;
  trendTerms: string[];
  active: boolean;
}
