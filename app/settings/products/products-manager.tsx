"use client";

import { useEffect, useState } from "react";
import { api } from "@/frontend/lib/api";
import type { Product, ProductInput } from "@/shared/types/product";

const EMPTY: ProductInput = {
  key: "",
  name: "",
  domain: "",
  siteUrl: "",
  channels: { discordWebhook: "" },
  trendTerms: [],
  active: true,
};

export function ProductsManager({ initial }: { initial: Product[] }) {
  const [products, setProducts] = useState<Product[]>(initial);
  const [form, setForm] = useState<ProductInput>(EMPTY);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Close modal on Esc.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeModal();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function closeModal() {
    setOpen(false);
    setForm(EMPTY);
    setEditingId(null);
    setError(null);
  }

  function openAdd() {
    setForm(EMPTY);
    setEditingId(null);
    setError(null);
    setOpen(true);
  }

  function edit(p: Product) {
    setEditingId(p._id);
    setForm({
      key: p.key,
      name: p.name,
      domain: p.domain,
      siteUrl: p.siteUrl,
      channels: { discordWebhook: p.channels?.discordWebhook ?? "" },
      trendTerms: p.trendTerms ?? [],
      active: p.active,
    });
    setError(null);
    setOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (editingId) {
        const { product } = await api.put<{ product: Product }>(
          `/api/products/${editingId}`,
          form,
        );
        setProducts((ps) => ps.map((p) => (p._id === editingId ? product : p)));
      } else {
        const { product } = await api.post<{ product: Product }>("/api/products", form);
        setProducts((ps) => [...ps, product]);
      }
      closeModal();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    if (!window.confirm("Delete this product?")) return;
    try {
      await api.del(`/api/products/${id}`);
      setProducts((ps) => ps.filter((p) => p._id !== id));
      if (editingId === id) closeModal();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-zinc-500">
          {products.length} product{products.length === 1 ? "" : "s"}
        </p>
        <button
          onClick={openAdd}
          className="rounded-md bg-foreground px-4 py-1.5 text-sm text-background"
        >
          + Add product
        </button>
      </div>

      {/* List */}
      <div className="flex flex-col gap-3">
        {products.length === 0 && (
          <div className="rounded-lg border border-dashed border-black/15 px-6 py-10 text-center text-sm text-zinc-500 dark:border-white/15">
            No products yet — click <b>Add product</b> to create one.
          </div>
        )}
        {products.map((p) => (
          <div
            key={p._id}
            className="flex items-center justify-between rounded-lg border border-black/10 px-4 py-3 dark:border-white/15"
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="font-medium">{p.name}</span>
                <span className="font-mono text-xs text-zinc-400">{p.key}</span>
                {!p.active && <span className="text-[11px] text-zinc-400">paused</span>}
              </div>
              <div className="mt-0.5 text-xs text-zinc-500">
                {p.domain} · {p.siteUrl}
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => edit(p)}
                className="rounded-md px-3 py-1 text-sm text-zinc-600 hover:bg-black/[.04] dark:text-zinc-300 dark:hover:bg-white/[.06]"
              >
                Edit
              </button>
              <button
                onClick={() => remove(p._id)}
                className="rounded-md px-3 py-1 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Modal */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="absolute inset-0 bg-black/50" onClick={closeModal} />
          <form
            onSubmit={save}
            className="relative z-10 max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl border border-black/10 bg-background p-5 shadow-xl dark:border-white/15"
          >
            <h2 className="font-medium">{editingId ? "Edit product" : "Add product"}</h2>

            <Field label="Key (lowercase, unique)">
              <input
                value={form.key}
                onChange={(e) => setForm({ ...form, key: e.target.value })}
                placeholder="mubazi"
                disabled={!!editingId}
                className={inputCls}
              />
            </Field>
            <Field label="Name">
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="MuBazi"
                className={inputCls}
              />
            </Field>
            <Field label="Domain">
              <input
                value={form.domain}
                onChange={(e) => setForm({ ...form, domain: e.target.value })}
                placeholder="mubazi.com"
                className={inputCls}
              />
            </Field>
            <Field label="GSC property (siteUrl)">
              <input
                value={form.siteUrl}
                onChange={(e) => setForm({ ...form, siteUrl: e.target.value })}
                placeholder="sc-domain:mubazi.com"
                className={inputCls}
              />
            </Field>
            <Field label="Discord webhook (optional)">
              <input
                value={form.channels.discordWebhook ?? ""}
                onChange={(e) =>
                  setForm({ ...form, channels: { ...form.channels, discordWebhook: e.target.value } })
                }
                placeholder="https://discord.com/api/webhooks/…"
                className={inputCls}
              />
            </Field>
            <Field label="Trend terms (comma-separated)">
              <input
                value={form.trendTerms.join(", ")}
                onChange={(e) =>
                  setForm({
                    ...form,
                    trendTerms: e.target.value
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                placeholder="ดูดวง, ปาจื้อ, ปีชง"
                className={inputCls}
              />
            </Field>
            <label className="mt-3 flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => setForm({ ...form, active: e.target.checked })}
              />
              Active
            </label>

            {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={closeModal}
                className="rounded-md px-4 py-2 text-sm text-zinc-500 hover:bg-black/[.04] dark:hover:bg-white/[.06]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-md bg-foreground px-4 py-2 text-sm text-background disabled:opacity-50"
              >
                {saving ? "Saving…" : editingId ? "Update" : "Add"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

const inputCls =
  "mt-1 w-full rounded-md border border-black/15 bg-transparent px-3 py-2 text-sm outline-none focus:border-black/40 disabled:opacity-50 dark:border-white/15 dark:focus:border-white/40";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="mt-3 block">
      <span className="text-xs text-zinc-500">{label}</span>
      {children}
    </label>
  );
}
