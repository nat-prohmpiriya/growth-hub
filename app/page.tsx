import { getOverview, type ProductOverview } from "@/backend/services/overview.service";
import { productRepository } from "@/backend/repositories/product.repository";
import type { Product } from "@/shared/types/product";
import { OverviewDashboard } from "./overview-dashboard";

export const dynamic = "force-dynamic";

export default async function OverviewPage() {
  let rows: ProductOverview[] = [];
  let products: Product[] = [];
  let error: string | null = null;
  try {
    [rows, products] = await Promise.all([getOverview(), productRepository.list()]);
  } catch (e) {
    error = (e as Error).message;
  }

  if (error) {
    return (
      <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
        Could not load: {error}
        <div className="mt-1 text-red-500">Check MONGODB_URI / MONGODB_DB_NAME.</div>
      </div>
    );
  }

  return <OverviewDashboard initialRows={rows} initialProducts={products} />;
}
