"use client";

import { useEffect, useState, useCallback } from "react";
import { api } from "@/frontend/lib/api";
import type { Product } from "@/shared/types/product";
import type { Content, ContentStatus } from "@/shared/types/content";
import type { GeneratedDraft } from "@/backend/schemas/content-gen.schema";

interface EditState {
  _id?: string;
  title: string;
  brief: string;
  body: string;
  status: ContentStatus;
  publishedUrl?: string;
}

const STATUS_NEXT: Record<ContentStatus, ContentStatus | null> = {
  draft: "review",
  review: "published",
  published: null,
};
const STATUS_BADGE: Record<ContentStatus, string> = {
  draft: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
  review: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  published: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300",
};

export function ContentManager({ products }: { products: Product[] }) {
  const [productId, setProductId] = useState(products[0]?._id ?? "");
  const [list, setList] = useState<Content[]>([]);
  const [editing, setEditing] = useState<EditState | null>(null);
  const [topic, setTopic] = useState("");
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async (pid: string) => {
    if (!pid) return;
    try {
      const { content } = await api.get<{ content: Content[] }>(`/api/content?productId=${pid}`);
      setList(content);
    } catch (e) {
      setMsg((e as Error).message);
    }
  }, []);

  useEffect(() => {
    load(productId);
  }, [productId, load]);

  async function generate() {
    if (!topic.trim()) return;
    setGenerating(true);
    setMsg(null);
    try {
      const { draft } = await api.post<{ draft: GeneratedDraft }>("/api/content/generate", {
        productId,
        topic: topic.trim(),
      });
      setEditing({
        title: draft.title,
        brief: draft.metaDescription,
        body: draft.bodyMarkdown,
        status: "draft",
      });
      setMsg("Draft generated — review & save.");
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setGenerating(false);
    }
  }

  async function save() {
    if (!editing) return;
    setSaving(true);
    setMsg(null);
    try {
      if (editing._id) {
        const { content } = await api.put<{ content: Content }>(`/api/content/${editing._id}`, {
          title: editing.title,
          brief: editing.brief,
          body: editing.body,
        });
        setList((l) => l.map((c) => (c._id === content._id ? content : c)));
      } else {
        const { content } = await api.post<{ content: Content }>("/api/content", {
          productId,
          title: editing.title,
          brief: editing.brief,
          body: editing.body,
        });
        setList((l) => [content, ...l]);
        setEditing({ ...editing, _id: content._id });
      }
      setMsg("Saved.");
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function advance(c: Content) {
    const next = STATUS_NEXT[c.status];
    if (!next) return;
    let publishedUrl: string | undefined;
    if (next === "published") {
      publishedUrl = window.prompt("Published URL (where did you post it)?") ?? undefined;
    }
    try {
      const { content } = await api.put<{ content: Content }>(`/api/content/${c._id}`, {
        status: next,
        ...(publishedUrl !== undefined ? { publishedUrl } : {}),
      });
      setList((l) => l.map((x) => (x._id === content._id ? content : x)));
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  async function remove(id: string) {
    if (!window.confirm("Delete this content?")) return;
    try {
      await api.del(`/api/content/${id}`);
      setList((l) => l.filter((c) => c._id !== id));
      if (editing?._id === id) setEditing(null);
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  function editExisting(c: Content) {
    setEditing({
      _id: c._id,
      title: c.title,
      brief: c.brief,
      body: c.body,
      status: c.status,
      publishedUrl: c.publishedUrl,
    });
    setMsg(null);
  }

  if (products.length === 0) {
    return <p className="text-sm text-zinc-500">Add a product first (Products tab).</p>;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <select
          value={productId}
          onChange={(e) => {
            setProductId(e.target.value);
            setEditing(null);
          }}
          className="rounded-md border border-black/15 bg-transparent px-3 py-1.5 text-sm dark:border-white/15"
        >
          {products.map((p) => (
            <option key={p._id} value={p._id}>
              {p.name}
            </option>
          ))}
        </select>
        {msg && <span className="text-sm text-zinc-500">{msg}</span>}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[340px_1fr]">
        {/* List */}
        <div className="flex flex-col gap-3">
          <div className="rounded-xl border border-black/10 p-4 dark:border-white/15">
            <p className="text-xs font-medium text-zinc-500">Generate new draft</p>
            <input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="หัวข้อ/คีย์เวิร์ด เช่น ดูดวงธาตุไฟ"
              className="mt-2 w-full rounded-md border border-black/15 bg-transparent px-3 py-2 text-sm outline-none focus:border-black/40 dark:border-white/15 dark:focus:border-white/40"
            />
            <button
              onClick={generate}
              disabled={generating || !topic.trim()}
              className="mt-2 w-full rounded-md bg-foreground px-4 py-2 text-sm text-background disabled:opacity-50"
            >
              {generating ? "Generating…" : "Generate with AI"}
            </button>
          </div>

          {list.length === 0 ? (
            <p className="px-1 text-sm text-zinc-500">No content yet.</p>
          ) : (
            list.map((c) => (
              <div
                key={c._id}
                className="rounded-lg border border-black/10 px-4 py-3 dark:border-white/15"
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    onClick={() => editExisting(c)}
                    className="text-left text-sm font-medium hover:underline"
                  >
                    {c.title}
                  </button>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] ${STATUS_BADGE[c.status]}`}>
                    {c.status}
                  </span>
                </div>
                <div className="mt-2 flex gap-2 text-xs">
                  {STATUS_NEXT[c.status] && (
                    <button
                      onClick={() => advance(c)}
                      className="rounded px-2 py-0.5 text-zinc-600 hover:bg-black/[.05] dark:text-zinc-300 dark:hover:bg-white/[.08]"
                    >
                      → {STATUS_NEXT[c.status]}
                    </button>
                  )}
                  <button
                    onClick={() => remove(c._id)}
                    className="rounded px-2 py-0.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                  >
                    delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Editor */}
        <div>
          {editing ? (
            <div className="rounded-xl border border-black/10 p-5 dark:border-white/15">
              <label className="block text-xs text-zinc-500">Title</label>
              <input
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="mt-1 w-full rounded-md border border-black/15 bg-transparent px-3 py-2 text-sm font-medium outline-none focus:border-black/40 dark:border-white/15 dark:focus:border-white/40"
              />
              <label className="mt-3 block text-xs text-zinc-500">Meta description</label>
              <textarea
                value={editing.brief}
                onChange={(e) => setEditing({ ...editing, brief: e.target.value })}
                rows={2}
                className="mt-1 w-full rounded-md border border-black/15 bg-transparent px-3 py-2 text-sm outline-none focus:border-black/40 dark:border-white/15 dark:focus:border-white/40"
              />
              <label className="mt-3 block text-xs text-zinc-500">Body (markdown)</label>
              <textarea
                value={editing.body}
                onChange={(e) => setEditing({ ...editing, body: e.target.value })}
                rows={20}
                className="mt-1 w-full rounded-md border border-black/15 bg-transparent px-3 py-2 font-mono text-xs outline-none focus:border-black/40 dark:border-white/15 dark:focus:border-white/40"
              />
              <div className="mt-3 flex items-center gap-2">
                <button
                  onClick={save}
                  disabled={saving}
                  className="rounded-md bg-foreground px-4 py-2 text-sm text-background disabled:opacity-50"
                >
                  {saving ? "Saving…" : editing._id ? "Update" : "Save draft"}
                </button>
                <button
                  onClick={() => setEditing(null)}
                  className="rounded-md px-4 py-2 text-sm text-zinc-500 hover:bg-black/[.04] dark:hover:bg-white/[.06]"
                >
                  Close
                </button>
                {editing.publishedUrl && (
                  <a
                    href={editing.publishedUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-blue-600 hover:underline"
                  >
                    view live ↗
                  </a>
                )}
              </div>
            </div>
          ) : (
            <div className="flex h-full min-h-40 items-center justify-center rounded-xl border border-dashed border-black/15 p-8 text-center text-sm text-zinc-500 dark:border-white/15">
              Generate a draft or pick one from the list to edit.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
