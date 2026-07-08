"use client";

import { useEffect, useState, useCallback } from "react";
import { api } from "@/frontend/lib/api";
import type { Product } from "@/shared/types/product";
import type { CompetitorWithLatest, CompetitorSnapshot } from "@/shared/types/competitor";

export function CompetitorsManager({ products }: { products: Product[] }) {
  const [productId, setProductId] = useState(products[0]?._id ?? "");
  const [list, setList] = useState<CompetitorWithLatest[]>([]);
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [scanning, setScanning] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [historyFor, setHistoryFor] = useState<string | null>(null);
  const [history, setHistory] = useState<CompetitorSnapshot[]>([]);

  const load = useCallback(async (pid: string) => {
    if (!pid) return;
    try {
      const { competitors } = await api.get<{ competitors: CompetitorWithLatest[] }>(
        `/api/competitors?productId=${pid}`,
      );
      setList(competitors);
    } catch (e) {
      setMsg((e as Error).message);
    }
  }, []);

  useEffect(() => {
    load(productId);
  }, [productId, load]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (!name.trim() || !url.trim()) return;
    try {
      await api.post("/api/competitors", { productId, name: name.trim(), url: url.trim() });
      setName("");
      setUrl("");
      await load(productId);
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  async function scan() {
    setScanning(true);
    setMsg(null);
    try {
      const res = await api.post<{ results: { changed: boolean }[] }>(
        "/api/jobs/competitor-scan",
        { productId },
      );
      const changed = res.results.filter((r) => r.changed).length;
      setMsg(`Checked ${res.results.length} — ${changed} changed.`);
      await load(productId);
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setScanning(false);
    }
  }

  async function remove(id: string) {
    if (!window.confirm("Remove this competitor and its history?")) return;
    try {
      await api.del(`/api/competitors/${id}`);
      setList((l) => l.filter((c) => c._id !== id));
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  async function toggleHistory(id: string) {
    if (historyFor === id) {
      setHistoryFor(null);
      return;
    }
    try {
      const { snapshots } = await api.get<{ snapshots: CompetitorSnapshot[] }>(
        `/api/competitors/${id}`,
      );
      setHistory(snapshots);
      setHistoryFor(id);
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  if (products.length === 0) {
    return <p className="text-sm text-zinc-500">Add a product first.</p>;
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
          {scanning ? "Checking…" : "Check now"}
        </button>
        {msg && <span className="text-sm text-zinc-500">{msg}</span>}
      </div>

      {/* Add form */}
      <form
        onSubmit={add}
        className="flex flex-wrap items-end gap-3 rounded-xl border border-black/10 p-4 dark:border-white/15"
      >
        <label className="flex flex-col text-xs text-zinc-500">
          Name
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="คู่แข่ง A"
            className="mt-1 rounded-md border border-black/15 bg-transparent px-3 py-1.5 text-sm dark:border-white/15"
          />
        </label>
        <label className="flex flex-1 flex-col text-xs text-zinc-500">
          URL
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://competitor.com/pricing"
            className="mt-1 w-full min-w-64 rounded-md border border-black/15 bg-transparent px-3 py-1.5 text-sm dark:border-white/15"
          />
        </label>
        <button
          type="submit"
          className="rounded-md bg-foreground px-4 py-1.5 text-sm text-background"
        >
          Add
        </button>
      </form>

      {/* List */}
      {list.length === 0 ? (
        <div className="rounded-lg border border-dashed border-black/15 px-6 py-10 text-center text-sm text-zinc-500 dark:border-white/15">
          No competitors yet. Add one above, then <b>Check now</b> to take the first
          snapshot.
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {list.map((c) => (
            <div key={c._id} className="rounded-xl border border-black/10 p-4 dark:border-white/15">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{c.name}</span>
                    {c.latest?.changed && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                        changed: {c.latest.changes.join(", ")}
                      </span>
                    )}
                    {c.latest?.error && (
                      <span className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] text-red-600 dark:bg-red-950 dark:text-red-300">
                        {c.latest.error}
                      </span>
                    )}
                  </div>
                  <a
                    href={c.url}
                    target="_blank"
                    rel="noreferrer"
                    className="block truncate text-xs text-blue-600 hover:underline"
                  >
                    {c.url}
                  </a>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    onClick={() => toggleHistory(c._id)}
                    className="rounded px-2 py-1 text-xs text-zinc-600 hover:bg-black/[.05] dark:text-zinc-300 dark:hover:bg-white/[.08]"
                  >
                    history
                  </button>
                  <button
                    onClick={() => remove(c._id)}
                    className="rounded px-2 py-1 text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                  >
                    remove
                  </button>
                </div>
              </div>

              {c.latest && !c.latest.error && (
                <div className="mt-2 grid grid-cols-1 gap-1 text-xs text-zinc-500 sm:grid-cols-2">
                  <div>
                    <span className="text-zinc-400">title:</span> {c.latest.title || "—"}
                  </div>
                  <div>
                    <span className="text-zinc-400">h1:</span> {c.latest.h1 || "—"}
                  </div>
                  <div>
                    <span className="text-zinc-400">price:</span>{" "}
                    {c.latest.priceHints.length ? c.latest.priceHints.join(", ") : "—"}
                  </div>
                  <div>
                    <span className="text-zinc-400">checked:</span>{" "}
                    {new Date(c.latest.capturedAt).toLocaleString()}
                  </div>
                </div>
              )}

              {historyFor === c._id && (
                <div className="mt-3 border-t border-black/5 pt-3 dark:border-white/10">
                  <p className="mb-1 text-xs font-medium text-zinc-500">History</p>
                  <div className="flex flex-col gap-1">
                    {history.length === 0 && (
                      <span className="text-xs text-zinc-400">no snapshots yet</span>
                    )}
                    {history.map((s) => (
                      <div key={s._id} className="flex items-center gap-2 text-xs">
                        <span className="text-zinc-400">
                          {new Date(s.capturedAt).toLocaleString()}
                        </span>
                        {s.error ? (
                          <span className="text-red-500">error: {s.error}</span>
                        ) : s.changed ? (
                          <span className="text-amber-600">changed: {s.changes.join(", ")}</span>
                        ) : (
                          <span className="text-zinc-400">no change</span>
                        )}
                      </div>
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
