import { NextResponse } from "next/server";
import { runPublishQueue } from "@/backend/services/publish.service";
import { isJobAuthorized } from "@/backend/lib/job-auth";
import { logger } from "@/backend/lib/logger";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

/** POST /api/jobs/publish-queue — send all due queued posts. Cron or dashboard. */
export async function POST(req: Request) {
  if (!(await isJobAuthorized(req))) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  try {
    const result = await runPublishQueue();
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    logger.error({ err: (err as Error).message }, "publish queue job failed");
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
