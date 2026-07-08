import { NextResponse } from "next/server";
import { keywordRepository } from "@/backend/repositories/keyword.repository";
import type { KeywordStatus } from "@/shared/types/keyword";
import { logger } from "@/backend/lib/logger";

const STATUSES: KeywordStatus[] = ["new", "watching", "targeted", "done"];

/** GET /api/keywords?productId=...&status=... — radar rows, scored & sorted. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const productId = url.searchParams.get("productId");
  const statusParam = url.searchParams.get("status");
  if (!productId) {
    return NextResponse.json({ error: "productId required" }, { status: 400 });
  }
  const status =
    statusParam && STATUSES.includes(statusParam as KeywordStatus)
      ? (statusParam as KeywordStatus)
      : undefined;

  try {
    const keywords = await keywordRepository.listByProduct(productId, { status });
    return NextResponse.json({ keywords });
  } catch (err) {
    logger.error({ err: (err as Error).message }, "list keywords failed");
    return NextResponse.json({ error: "internal error" }, { status: 500 });
  }
}
