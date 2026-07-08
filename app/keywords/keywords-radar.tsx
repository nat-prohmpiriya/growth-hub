"use client";

import { useEffect, useState, useCallback } from "react";
import { api } from "@/frontend/lib/api";
import type { Product } from "@/shared/types/product";
import type { Keyword, KeywordStatus } from "@/shared/types/keyword";
import { opportunityTier } from "@/shared/lib/opportunity";

type ScoredKeyword = Keyword & { opportunity: number };

const STATUS_NEXT: Record<KeywordStatus, KeywordStatus | null> = {
  new: "watching",
  watching: "targeted",
  targeted: "done",
  done: null,
};

export function KeywordsRadar({ products }: { products: Product[] }) {
  const [productId, setProductId] = useState<string>(products[0]?._id ?? "");
  const [keywords, setKeywords] = useState<ScoredKeyword[]>([]);
  const [loading, setLoading] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async (pid: string) => {
    if (!pid) return;
    setLoading(true);
    setMsg(null);
    try {
      const { keywords } = await api.get<{ keywords: ScoredKeyword[] }>(
        `/api/keywords?productId=${pid}`,
      );
      setKeywords(keywords);
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(productId);
  }, [productId, load]);

  async function scan() {
    setScanning(true);
    setMsg(null);
    try {
      const res = await api.post<{ results: { product: string; rows: number; upserted: number; error?: string }[] }>(
        "/api/jobs/gsc-scan",
        { productId },
      );
      const r = res.results[0];
      if (r?.error) setMsg(`Scan error: ${r.error}`);
      else setMsg(`Scanned ${r?.rows ?? 0} queries, saved ${r?.upserted ?? 0}.`);
      await load(productId);
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setScanning(false);
    }
  }

  async function advance(k: ScoredKeyword) {
    const next = STATUS_NEXT[k.status];
    if (!next) return;
    setKeywords((ks) => ks.map((x) => (x._id === k._id ? { ...x, status: next } : x)));
    try {
      await fetch(`/api/keywords/${k._id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
    } catch {
      /* optimistic; ignore */
    }
  }

  if (products.length === 0) {
    return <p className="text-sm text-zinc-500">Add a product first (Products tab).</p>;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <select
          value={productId}
          onChange={(e) => setProductId(e.target.value)}
          className="rounded-md border border-black/15 bg-transparent px-3 py-1.5 text-sm dark:border-white/15"
        >
          {products.map((p) => (
            <option key={p._id} value={p._id}>
              {p.name}
            </option>
          ))}
        </select>
        <button
          onClick={scan}
          disabled={scanning}
          className="rounded-md bg-foreground px-4 py-1.5 text-sm text-background disabled:opacity-50"
        >
          {scanning ? "Scanning GSC…" : "Scan now"}
        </button>
        {msg && <span className="text-sm text-zinc-500">{msg}</span>}
      </div>

      {loading ? (
        <p className="text-sm text-zinc-500">Loading…</p>
      ) : keywords.length === 0 ? (
        <div className="rounded-lg border border-dashed border-black/15 px-6 py-10 text-center text-sm text-zinc-500 dark:border-white/15">
          No keywords yet. Click <b>Scan now</b> to pull from Google Search Console.
          <div className="mt-1 text-xs text-zinc-400">
            (Requires GSC_SERVICE_ACCOUNT_JSON in env + the service account added to this
            property.)
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-black/10 dark:border-white/15">
          <table className="w-full text-sm">
            <thead className="bg-black/[.03] text-left text-xs text-zinc-500 dark:bg-white/[.04]">
              <tr>
                <th className="px-3 py-2 font-medium">Query</th>
                <th className="px-3 py-2 text-right font-medium">Impr</th>
                <th className="px-3 py-2 text-right font-medium">Clicks</th>
                <th className="px-3 py-2 text-right font-medium">Pos</th>
                <th className="px-3 py-2 text-right font-medium">Opportunity</th>
                <th className="px-3 py-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {keywords.map((k) => {
                const tier = opportunityTier(k.opportunity);
                return (
                  <tr key={k._id} className="border-t border-black/5 dark:border-white/10">
                    <td className="px-3 py-2">{k.query}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{k.impressions}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{k.clicks}</td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {k.position.toFixed(1)}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <span
                        className={`rounded px-1.5 py-0.5 text-xs tabular-nums ${
                          tier === "high"
                            ? "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300"
                            : tier === "medium"
                              ? "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
                              : "text-zinc-400"
                        }`}
                      >
                        {k.opportunity}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <button
                        onClick={() => advance(k)}
                        disabled={!STATUS_NEXT[k.status]}
                        className="rounded px-2 py-0.5 text-xs text-zinc-600 hover:bg-black/[.05] disabled:opacity-40 dark:text-zinc-300 dark:hover:bg-white/[.08]"
                        title={STATUS_NEXT[k.status] ? `→ ${STATUS_NEXT[k.status]}` : "done"}
                      >
                        {k.status}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
