/**
 * Google Search Console client (read-only) via a service account.
 *
 * Auth: GSC_SERVICE_ACCOUNT_JSON holds the service-account key, either as raw
 * JSON or base64-encoded JSON (base64 is easier to keep on one env line).
 * The service account must be added as a user on each GSC property.
 */

import { google } from "googleapis";

const SCOPE = "https://www.googleapis.com/auth/webmasters.readonly";

function getAuth() {
  const raw = process.env.GSC_SERVICE_ACCOUNT_JSON;
  if (!raw) throw new Error("GSC_SERVICE_ACCOUNT_JSON is not set");
  const json = raw.trim().startsWith("{")
    ? raw
    : Buffer.from(raw, "base64").toString("utf8");
  const credentials = JSON.parse(json);
  return new google.auth.GoogleAuth({ credentials, scopes: [SCOPE] });
}

export interface GscRow {
  query: string;
  impressions: number;
  clicks: number;
  /** Average position (lower = better). */
  position: number;
  /** Click-through rate 0..1. */
  ctr: number;
}

/**
 * Query the top queries for a property over a date window.
 * @param siteUrl GSC property, e.g. "sc-domain:mubazi.com".
 */
export async function fetchSearchAnalytics(
  siteUrl: string,
  startDate: string,
  endDate: string,
  rowLimit = 1000,
): Promise<GscRow[]> {
  const auth = getAuth();
  const sc = google.searchconsole({ version: "v1", auth });
  const res = await sc.searchanalytics.query({
    siteUrl,
    requestBody: {
      startDate,
      endDate,
      dimensions: ["query"],
      rowLimit,
    },
  });
  const rows = res.data.rows ?? [];
  return rows
    .map((r) => ({
      query: r.keys?.[0] ?? "",
      impressions: r.impressions ?? 0,
      clicks: r.clicks ?? 0,
      position: r.position ?? 0,
      ctr: r.ctr ?? 0,
    }))
    .filter((r) => r.query);
}
