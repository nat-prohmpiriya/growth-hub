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

function fromProduct(p: Product): ProductInput {
  return {
    key: p.key,
    name: p.name,
    domain: p.domain,
    siteUrl: p.siteUrl,
    channels: { discordWebhook: p.channels?.discordWebhook ?? "" },
    trendTerms: p.trendTerms ?? [],
    active: p.active,
  };
}

/** Create/edit product modal. Rendered only while open (parent controls mount). */
export function ProductFormModal({
  product,
  onClose,
  onSaved,
}: {
  /** null = create, else edit. */
  product: Product | null;
  onClose: () => void;
  onSaved: (p: Product) => void;
}) {
  const editingId = product?._id ?? null;
  const [form, setForm] = useState<ProductInput>(product ? fromProduct(product) : EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const { product: saved } = editingId
        ? await api.put<{ product: Product }>(`/api/products/${editingId}`, form)
        : await api.post<{ product: Product }>("/api/products", form);
      onSaved(saved);
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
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
            onClick={onClose}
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
