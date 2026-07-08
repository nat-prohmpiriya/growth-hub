"use client";

import { useEffect, useState, useCallback } from "react";
import { api } from "@/frontend/lib/api";
import type { Product } from "@/shared/types/product";
import type { TrendView } from "@/backend/repositories/trend.repository";

const DIR_BADGE: Record<TrendView["direction"], string> = {
  rising: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300",
  flat: "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400",
  falling: "bg-red-100 text-red-600 dark:bg-red-950 dark:text-red-300",
};
const DIR_ARROW: Record<TrendView["direction"], string> = {
  rising: "↗",
  flat: "→",
  falling: "↘",
};

export function TrendsView({ products }: { products: Product[] }) {
  const [productId, setProductId] = useState<string>(products[0]?._id ?? "");
  const [trends, setTrends] = useState<TrendView[]>([]);
  const [loading, setLoading] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const selected = products.find((p) => p._id === productId);

  const load = useCallback(async (pid: string) => {
    if (!pid) return;
    setLoading(true);
    setMsg(null);
    try {
      const { trends } = await api.get<{ trends: TrendView[] }>(`/api/trends?productId=${pid}`);
      setTrends(trends);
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
      const res = await api.post<{ results: { ok: number; failed: number; note?: string }[] }>(
        "/api/jobs/trends-scan",
        { productId },
      );
      const r = res.results[0];
      if (r?.note) setMsg(r.note);
      else setMsg(`Fetched ${r?.ok ?? 0} terms (${r?.failed ?? 0} failed).`);
      await load(productId);
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setScanning(false);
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
          {scanning ? "Fetching Trends…" : "Scan now"}
        </button>
        {msg && <span className="text-sm text-zinc-500">{msg}</span>}
      </div>

      {selected && (selected.trendTerms?.length ?? 0) === 0 && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
          No trend terms set for <b>{selected.name}</b>. Add some in Products (e.g. ดูดวง,
          ปาจื้อ, ปีชง) then scan.
        </div>
      )}

      {loading ? (
        <p className="text-sm text-zinc-500">Loading…</p>
      ) : trends.length === 0 ? (
        <div className="rounded-lg border border-dashed border-black/15 px-6 py-10 text-center text-sm text-zinc-500 dark:border-white/15">
          No trend data yet. Click <b>Scan now</b> to pull from Google Trends (TH).
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {trends.map((t) => (
            <div key={t._id} className="rounded-xl border border-black/10 p-5 dark:border-white/15">
              <div className="flex items-center justify-between">
                <h3 className="font-medium">{t.term}</h3>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs ${DIR_BADGE[t.direction]}`}
                >
                  {DIR_ARROW[t.direction]} {t.direction} · {t.interestScore}
                </span>
              </div>

              {t.risingQueries.length > 0 && (
                <div className="mt-3">
                  <p className="text-xs font-medium text-green-700 dark:text-green-400">
                    Rising (content ideas)
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {t.risingQueries.slice(0, 8).map((q) => (
                      <span
                        key={q}
                        className="rounded bg-green-50 px-2 py-0.5 text-xs text-green-800 dark:bg-green-950/60 dark:text-green-300"
                      >
                        {q}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {t.topQueries.length > 0 && (
                <div className="mt-3">
                  <p className="text-xs font-medium text-zinc-500">Top related</p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {t.topQueries.slice(0, 6).map((q) => (
                      <span
                        key={q}
                        className="rounded bg-black/[.04] px-2 py-0.5 text-xs text-zinc-600 dark:bg-white/[.06] dark:text-zinc-300"
                      >
                        {q}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
