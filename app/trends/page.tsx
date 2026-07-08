import { productRepository } from "@/backend/repositories/product.repository";
import { TrendsView } from "./trends-view";

export const dynamic = "force-dynamic";

export default async function TrendsPage() {
  let products: Awaited<ReturnType<typeof productRepository.list>> = [];
  let error: string | null = null;
  try {
    products = await productRepository.list();
  } catch (e) {
    error = (e as Error).message;
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Trends</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Google Trends (TH) for each product&apos;s terms. Rising queries are fresh
          content ideas — what people are starting to search around your topic.
        </p>
      </div>

      {error ? (
        <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          Could not load products: {error}
        </div>
      ) : (
        <TrendsView products={products} />
      )}
    </div>
  );
}
