import { NextResponse } from "next/server";
import { runTrendsScan } from "@/backend/services/trends-scan.service";
import { isJobAuthorized } from "@/backend/lib/job-auth";
import { logger } from "@/backend/lib/logger";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

/**
 * POST /api/jobs/trends-scan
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
    const results = await runTrendsScan(productId);
    logger.info({ products: results.length }, "trends scan done");
    return NextResponse.json({ ok: true, results });
  } catch (err) {
    logger.error({ err: (err as Error).message }, "trends scan job failed");
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
