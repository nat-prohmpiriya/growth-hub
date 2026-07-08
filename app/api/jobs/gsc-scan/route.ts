import { NextResponse } from "next/server";
import { runGscScan } from "@/backend/services/gsc-scan.service";
import { isJobAuthorized } from "@/backend/lib/job-auth";
import { logger } from "@/backend/lib/logger";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * POST /api/jobs/gsc-scan
 * Body (optional): { productId?: string } — scan one product; omit for all active.
 */
export async function POST(req: Request) {
  if (!(await isJobAuthorized(req))) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let productId: string | undefined;
  try {
    const body = await req.json();
    productId = body?.productId || undefined;
  } catch {
    /* no body = scan all */
  }

  try {
    const results = await runGscScan(productId);
    const totalUpserted = results.reduce((s, r) => s + r.upserted, 0);
    logger.info({ products: results.length, totalUpserted }, "gsc scan done");
    return NextResponse.json({ ok: true, results });
  } catch (err) {
    logger.error({ err: (err as Error).message }, "gsc scan job failed");
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
