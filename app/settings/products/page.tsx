import { productRepository } from "@/backend/repositories/product.repository";
import { ProductsManager } from "./products-manager";

export const dynamic = "force-dynamic";

export default async function ProductsSettingsPage() {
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
        <h1 className="text-2xl font-semibold tracking-tight">Products</h1>
        <p className="mt-1 text-sm text-zinc-500">
          The products growth-hub markets. Everything (keywords, content, trends) is
          scoped by product — add one here to bring it into every dashboard.
        </p>
      </div>

      {error ? (
        <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          Could not load products: {error}
          <div className="mt-1 text-red-500">Check MONGODB_URI / MONGODB_DB_NAME.</div>
        </div>
      ) : (
        <ProductsManager initial={products} />
      )}
    </div>
  );
}
