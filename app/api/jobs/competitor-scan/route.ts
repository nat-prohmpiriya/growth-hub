import { NextResponse } from "next/server";
import { runCompetitorScan } from "@/backend/services/competitor-scan.service";
import { isJobAuthorized } from "@/backend/lib/job-auth";
import { logger } from "@/backend/lib/logger";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

/** POST /api/jobs/competitor-scan  { productId? } — scrape & diff competitors. */
export async function POST(req: Request) {
  if (!(await isJobAuthorized(req))) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  let productId: string | undefined;
  try {
    const body = await req.json();
    productId = body?.productId || undefined;
  } catch {
    /* scan all */
  }
  try {
    const results = await runCompetitorScan(productId);
    const changed = results.filter((r) => r.changed).length;
    logger.info({ scanned: results.length, changed }, "competitor scan job done");
    return NextResponse.json({ ok: true, results });
  } catch (err) {
    logger.error({ err: (err as Error).message }, "competitor scan job failed");
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
