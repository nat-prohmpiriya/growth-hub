import { NextResponse } from "next/server";
import { competitorRepository } from "@/backend/repositories/competitor.repository";
import { logger } from "@/backend/lib/logger";

/** GET /api/competitors?productId=... — competitors + latest snapshot. */
export async function GET(req: Request) {
  const productId = new URL(req.url).searchParams.get("productId");
  if (!productId) return NextResponse.json({ error: "productId required" }, { status: 400 });
  try {
    const competitors = await competitorRepository.listByProduct(productId);
    return NextResponse.json({ competitors });
  } catch (err) {
    logger.error({ err: (err as Error).message }, "list competitors failed");
    return NextResponse.json({ error: "internal error" }, { status: 500 });
  }
}

/** POST /api/competitors — add a competitor. Body: { productId, name, url }. */
export async function POST(req: Request) {
  let body: { productId?: string; name?: string; url?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }
  const { productId, name, url } = body;
  if (!productId || !name || !url) {
    return NextResponse.json({ error: "productId, name, url required" }, { status: 400 });
  }
  try {
    const parsed = new URL(url); // validate
    void parsed;
  } catch {
    return NextResponse.json({ error: "invalid url" }, { status: 422 });
  }
  try {
    const competitor = await competitorRepository.create({ productId, name, url });
    return NextResponse.json({ competitor }, { status: 201 });
  } catch (err) {
    logger.error({ err: (err as Error).message }, "create competitor failed");
    return NextResponse.json({ error: "internal error" }, { status: 500 });
  }
}
