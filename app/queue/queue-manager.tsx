"use client";

import { useEffect, useState, useCallback } from "react";
import { api } from "@/frontend/lib/api";
import type { Product } from "@/shared/types/product";
import type { Content } from "@/shared/types/content";
import type { QueueItemView } from "@/backend/repositories/post-queue.repository";

const CHANNELS = ["discord", "fb", "line"] as const;
const STATUS_BADGE: Record<QueueItemView["status"], string> = {
  queued: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  sent: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300",
  failed: "bg-red-100 text-red-600 dark:bg-red-950 dark:text-red-300",
};

export function QueueManager({ products }: { products: Product[] }) {
  const [productId, setProductId] = useState(products[0]?._id ?? "");
  const [queue, setQueue] = useState<QueueItemView[]>([]);
  const [contents, setContents] = useState<Content[]>([]);
  const [contentId, setContentId] = useState("");
  const [channel, setChannel] = useState<(typeof CHANNELS)[number]>("discord");
  const [scheduledAt, setScheduledAt] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  const load = useCallback(async (pid: string) => {
    if (!pid) return;
    try {
      const [{ queue }, { content }] = await Promise.all([
        api.get<{ queue: QueueItemView[] }>(`/api/queue?productId=${pid}`),
        api.get<{ content: Content[] }>(`/api/content?productId=${pid}`),
      ]);
      setQueue(queue);
      setContents(content);
      if (content[0]) setContentId((prev) => prev || content[0]._id);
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
    if (!contentId || !scheduledAt) {
      setMsg("pick content and time");
      return;
    }
    try {
      const { item } = await api.post<{ item: QueueItemView }>("/api/queue", {
        productId,
        contentId,
        channel,
        scheduledAt: new Date(scheduledAt).toISOString(),
      });
      setQueue((q) => [item, ...q]);
      setScheduledAt("");
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  async function runDue() {
    setRunning(true);
    setMsg(null);
    try {
      const res = await api.post<{ processed: number; sent: number; failed: number }>(
        "/api/jobs/publish-queue",
        {},
      );
      setMsg(`Ran ${res.processed} due — ${res.sent} sent, ${res.failed} failed.`);
      await load(productId);
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setRunning(false);
    }
  }

  async function cancel(id: string) {
    try {
      await api.del(`/api/queue/${id}`);
      setQueue((q) => q.filter((x) => x._id !== id));
    } catch (e) {
      setMsg((e as Error).message);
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
          onClick={runDue}
          disabled={running}
          className="rounded-md bg-foreground px-4 py-1.5 text-sm text-background disabled:opacity-50"
        >
          {running ? "Running…" : "Run due now"}
        </button>
        {msg && <span className="text-sm text-zinc-500">{msg}</span>}
      </div>

      {/* Add form */}
      <form
        onSubmit={add}
        className="flex flex-wrap items-end gap-3 rounded-xl border border-black/10 p-4 dark:border-white/15"
      >
        <label className="flex flex-col text-xs text-zinc-500">
          Content
          <select
            value={contentId}
            onChange={(e) => setContentId(e.target.value)}
            className="mt-1 min-w-52 rounded-md border border-black/15 bg-transparent px-3 py-1.5 text-sm dark:border-white/15"
          >
            {contents.length === 0 && <option value="">— no content yet —</option>}
            {contents.map((c) => (
              <option key={c._id} value={c._id}>
                {c.status === "published" ? "✓ " : ""}
                {c.title}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col text-xs text-zinc-500">
          Channel
          <select
            value={channel}
            onChange={(e) => setChannel(e.target.value as (typeof CHANNELS)[number])}
            className="mt-1 rounded-md border border-black/15 bg-transparent px-3 py-1.5 text-sm dark:border-white/15"
          >
            {CHANNELS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col text-xs text-zinc-500">
          When
          <input
            type="datetime-local"
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
            className="mt-1 rounded-md border border-black/15 bg-transparent px-3 py-1.5 text-sm dark:border-white/15"
          />
        </label>
        <button
          type="submit"
          disabled={!contentId}
          className="rounded-md bg-foreground px-4 py-1.5 text-sm text-background disabled:opacity-50"
        >
          Schedule
        </button>
      </form>

      {/* List */}
      {queue.length === 0 ? (
        <div className="rounded-lg border border-dashed border-black/15 px-6 py-10 text-center text-sm text-zinc-500 dark:border-white/15">
          Nothing queued. Schedule a published post above. (discord works now; fb/line need
          tokens in env.)
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-black/10 dark:border-white/15">
          <table className="w-full text-sm">
            <thead className="bg-black/[.03] text-left text-xs text-zinc-500 dark:bg-white/[.04]">
              <tr>
                <th className="px-3 py-2 font-medium">Content</th>
                <th className="px-3 py-2 font-medium">Channel</th>
                <th className="px-3 py-2 font-medium">When</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {queue.map((q) => (
                <tr key={q._id} className="border-t border-black/5 dark:border-white/10">
                  <td className="px-3 py-2">{q.contentTitle}</td>
                  <td className="px-3 py-2">{q.channel}</td>
                  <td className="px-3 py-2 text-xs text-zinc-500">
                    {new Date(q.scheduledAt).toLocaleString()}
                  </td>
                  <td className="px-3 py-2">
                    <span className={`rounded-full px-2 py-0.5 text-[11px] ${STATUS_BADGE[q.status]}`}>
                      {q.status}
                    </span>
                    {q.result && q.status === "failed" && (
                      <span className="ml-2 text-[11px] text-red-500">{q.result}</span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-right">
                    {q.status === "queued" && (
                      <button
                        onClick={() => cancel(q._id)}
                        className="rounded px-2 py-0.5 text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                      >
                        cancel
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
