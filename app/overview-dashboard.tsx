"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { api } from "@/frontend/lib/api";
import { ProductFormModal } from "@/frontend/components/product-form-modal";
import type { Product } from "@/shared/types/product";
import type { ProductOverview } from "@/backend/services/overview.service";

function zeroStats(p: Product): ProductOverview {
  return {
    productId: p._id,
    key: p.key,
    name: p.name,
    domain: p.domain,
    active: p.active,
    keywords: { total: 0, topOpportunity: 0 },
    content: { draft: 0, review: 0, published: 0 },
    queuePending: 0,
    trends: { terms: 0, rising: 0 },
  };
}

export function OverviewDashboard({
  initialRows,
  initialProducts,
}: {
  initialRows: ProductOverview[];
  initialProducts: Product[];
}) {
  const [rows, setRows] = useState<ProductOverview[]>(initialRows);
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [modal, setModal] = useState<{ product: Product | null } | null>(null);
  const [menuId, setMenuId] = useState<string | null>(null);

  // Close the kebab menu on any outside click.
  useEffect(() => {
    if (!menuId) return;
    const close = () => setMenuId(null);
    window.addEventListener("click", close);
    return () => window.removeEventListener("click", close);
  }, [menuId]);

  const totals = rows.reduce(
    (t, r) => ({
      keywords: t.keywords + r.keywords.total,
      published: t.published + r.content.published,
      queue: t.queue + r.queuePending,
    }),
    { keywords: 0, published: 0, queue: 0 },
  );

  function onSaved(saved: Product) {
    setProducts((ps) => {
      const exists = ps.some((p) => p._id === saved._id);
      return exists ? ps.map((p) => (p._id === saved._id ? saved : p)) : [...ps, saved];
    });
    setRows((rs) => {
      const exists = rs.some((r) => r.productId === saved._id);
      if (!exists) return [...rs, zeroStats(saved)];
      return rs.map((r) =>
        r.productId === saved._id
          ? { ...r, name: saved.name, domain: saved.domain, active: saved.active }
          : r,
      );
    });
  }

  async function remove(productId: string) {
    setMenuId(null);
    if (!window.confirm("Delete this product?")) return;
    try {
      await api.del(`/api/products/${productId}`);
      setProducts((ps) => ps.filter((p) => p._id !== productId));
      setRows((rs) => rs.filter((r) => r.productId !== productId));
    } catch (e) {
      alert((e as Error).message);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Overview</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Where every product stands across the pipeline — keywords found, content
            written, posts queued.
          </p>
        </div>
        <button
          onClick={() => setModal({ product: null })}
          className="shrink-0 rounded-md bg-foreground px-4 py-2 text-sm text-background"
        >
          + Create product
        </button>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-lg border border-dashed border-black/15 px-6 py-10 text-center dark:border-white/15">
          <p className="text-sm text-zinc-500">No products yet.</p>
          <button
            onClick={() => setModal({ product: null })}
            className="mt-3 rounded-md bg-foreground px-4 py-2 text-sm text-background"
          >
            Create product
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-4">
            <Summary label="Keywords tracked" value={totals.keywords} />
            <Summary label="Published content" value={totals.published} />
            <Summary label="Queued posts" value={totals.queue} />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {rows.map((r) => {
              const product = products.find((p) => p._id === r.productId);
              return (
                <div
                  key={r.productId}
                  className="rounded-xl border border-black/10 p-5 dark:border-white/15"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h2 className="font-medium">{r.name}</h2>
                      <p className="text-xs text-zinc-500">{r.domain}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] ${
                          r.active
                            ? "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300"
                            : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800"
                        }`}
                      >
                        {r.active ? "active" : "paused"}
                      </span>

                      {/* Kebab menu */}
                      <div className="relative">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setMenuId(menuId === r.productId ? null : r.productId);
                          }}
                          className="rounded-md px-1.5 py-1 text-zinc-400 hover:bg-black/[.05] dark:hover:bg-white/[.08]"
                          aria-label="actions"
                        >
                          ⋮
                        </button>
                        {menuId === r.productId && (
                          <div
                            className="absolute right-0 top-8 z-20 w-32 overflow-hidden rounded-lg border border-black/10 bg-background shadow-lg dark:border-white/15"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              onClick={() => {
                                setMenuId(null);
                                if (product) setModal({ product });
                              }}
                              className="block w-full px-3 py-2 text-left text-sm hover:bg-black/[.04] dark:hover:bg-white/[.06]"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => remove(r.productId)}
                              className="block w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                            >
                              Delete
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <Stat
                      href="/keywords"
                      label="Keywords"
                      value={r.keywords.total}
                      sub={r.keywords.topOpportunity > 0 ? `top opp ${r.keywords.topOpportunity}` : "no data"}
                    />
                    <Stat
                      href="/trends"
                      label="Trends"
                      value={r.trends.terms}
                      sub={r.trends.rising > 0 ? `${r.trends.rising} rising` : "—"}
                    />
                    <Stat
                      href="/content"
                      label="Content"
                      value={r.content.draft + r.content.review + r.content.published}
                      sub={`${r.content.published} published · ${r.content.draft} draft`}
                    />
                    <Stat
                      href="/queue"
                      label="Queue"
                      value={r.queuePending}
                      sub={r.queuePending > 0 ? "pending" : "empty"}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {modal && (
        <ProductFormModal
          product={modal.product}
          onClose={() => setModal(null)}
          onSaved={onSaved}
        />
      )}
    </div>
  );
}

function Summary({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-black/10 p-4 dark:border-white/15">
      <div className="text-2xl font-semibold tabular-nums">{value}</div>
      <div className="mt-0.5 text-xs text-zinc-500">{label}</div>
    </div>
  );
}

function Stat({
  href,
  label,
  value,
  sub,
}: {
  href: string;
  label: string;
  value: number;
  sub: string;
}) {
  return (
    <Link
      href={href}
      className="rounded-lg border border-black/5 px-3 py-2 transition-colors hover:bg-black/[.03] dark:border-white/10 dark:hover:bg-white/[.04]"
    >
      <div className="text-xs text-zinc-500">{label}</div>
      <div className="mt-0.5 text-lg font-semibold tabular-nums">{value}</div>
      <div className="text-[11px] text-zinc-400">{sub}</div>
    </Link>
  );
}
