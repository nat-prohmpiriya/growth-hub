/**
 * Google Trends wrapper (via the unofficial `google-trends-api`).
 *
 * ⚠️ This library scrapes Google's internal endpoints — it can break or get
 * rate-limited without notice. Every call guards for an HTML response (the
 * classic "blocked" signal) and returns a typed result instead of throwing on
 * that case, so one bad term doesn't kill a whole scan.
 */

import googleTrends from "google-trends-api";
import { logger } from "@/backend/lib/logger";

export type TrendDirection = "rising" | "flat" | "falling";

export interface TermTrend {
  term: string;
  interestScore: number;
  direction: TrendDirection;
  risingQueries: string[];
  topQueries: string[];
  ok: boolean;
  error?: string;
}

function parseOrNull(raw: string): unknown | null {
  if (!raw || raw.trim().startsWith("<")) return null; // HTML = blocked
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

interface RankedKeyword {
  query?: string;
}
interface RankedList {
  rankedKeyword?: RankedKeyword[];
}

async function relatedQueries(term: string, geo: string) {
  const raw = await googleTrends.relatedQueries({ keyword: term, geo, hl: "th" });
  const j = parseOrNull(raw) as { default?: { rankedList?: RankedList[] } } | null;
  if (!j) return null;
  const ranked = j.default?.rankedList ?? [];
  const top = (ranked[0]?.rankedKeyword ?? []).map((x) => x.query ?? "").filter(Boolean);
  const rising = (ranked[1]?.rankedKeyword ?? []).map((x) => x.query ?? "").filter(Boolean);
  return { top: top.slice(0, 10), rising: rising.slice(0, 10) };
}

interface TimelinePoint {
  value?: number[];
}

async function interestOverTime(term: string, geo: string) {
  const startTime = new Date();
  startTime.setUTCDate(startTime.getUTCDate() - 90);
  const raw = await googleTrends.interestOverTime({ keyword: term, geo, startTime });
  const j = parseOrNull(raw) as
    | { default?: { timelineData?: TimelinePoint[] } }
    | null;
  if (!j) return null;
  const series = (j.default?.timelineData ?? [])
    .map((p) => p.value?.[0] ?? 0)
    .filter((n) => Number.isFinite(n));
  if (series.length === 0) return { score: 0, direction: "flat" as TrendDirection };

  const score = series[series.length - 1];
  const mid = Math.floor(series.length / 2);
  const firstAvg = avg(series.slice(0, mid));
  const secondAvg = avg(series.slice(mid));
  const delta = secondAvg - firstAvg;
  const direction: TrendDirection = delta > 5 ? "rising" : delta < -5 ? "falling" : "flat";
  return { score, direction };
}

function avg(xs: number[]): number {
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
}

/** Fetch a single term's trend snapshot. Never throws — returns ok:false on failure. */
export async function fetchTermTrend(term: string, geo = "TH"): Promise<TermTrend> {
  try {
    const [related, interest] = await Promise.all([
      relatedQueries(term, geo),
      interestOverTime(term, geo),
    ]);
    if (!related && !interest) {
      return {
        term,
        interestScore: 0,
        direction: "flat",
        risingQueries: [],
        topQueries: [],
        ok: false,
        error: "blocked or no data (HTML response)",
      };
    }
    return {
      term,
      interestScore: interest?.score ?? 0,
      direction: interest?.direction ?? "flat",
      risingQueries: related?.rising ?? [],
      topQueries: related?.top ?? [],
      ok: true,
    };
  } catch (err) {
    const msg = (err as Error).message;
    logger.warn({ term, err: msg }, "trends fetch failed");
    return {
      term,
      interestScore: 0,
      direction: "flat",
      risingQueries: [],
      topQueries: [],
      ok: false,
      error: msg,
    };
  }
}
