import { NextResponse } from "next/server";
import { trendRepository } from "@/backend/repositories/trend.repository";
import { logger } from "@/backend/lib/logger";

/** GET /api/trends?productId=... — trend snapshots for a product. */
export async function GET(req: Request) {
  const productId = new URL(req.url).searchParams.get("productId");
  if (!productId) {
    return NextResponse.json({ error: "productId required" }, { status: 400 });
  }
  try {
    const trends = await trendRepository.listByProduct(productId);
    return NextResponse.json({ trends });
  } catch (err) {
    logger.error({ err: (err as Error).message }, "list trends failed");
    return NextResponse.json({ error: "internal error" }, { status: 500 });
  }
}
