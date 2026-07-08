import { productRepository } from "@/backend/repositories/product.repository";
import { QueueManager } from "./queue-manager";

export const dynamic = "force-dynamic";

export default async function QueuePage() {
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
        <h1 className="text-2xl font-semibold tracking-tight">Queue</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Schedule content to post out to channels. The SG2 cron (or the button) sends
          anything past its scheduled time. Discord works now; FB/LINE need tokens.
        </p>
      </div>

      {error ? (
        <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          Could not load products: {error}
        </div>
      ) : (
        <QueueManager products={products} />
      )}
    </div>
  );
}
