import { NextResponse } from "next/server";
import { contentRepository } from "@/backend/repositories/content.repository";
import { logger } from "@/backend/lib/logger";

/** GET /api/content?productId=... — list content for a product. */
export async function GET(req: Request) {
  const productId = new URL(req.url).searchParams.get("productId");
  if (!productId) return NextResponse.json({ error: "productId required" }, { status: 400 });
  try {
    const content = await contentRepository.listByProduct(productId);
    return NextResponse.json({ content });
  } catch (err) {
    logger.error({ err: (err as Error).message }, "list content failed");
    return NextResponse.json({ error: "internal error" }, { status: 500 });
  }
}

/** POST /api/content — save a new draft. Body: { productId, title, brief, body }. */
export async function POST(req: Request) {
  let body: { productId?: string; title?: string; brief?: string; body?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }
  if (!body.productId || !body.title) {
    return NextResponse.json({ error: "productId and title required" }, { status: 400 });
  }
  try {
    const content = await contentRepository.create({
      productId: body.productId,
      title: body.title,
      brief: body.brief ?? "",
      body: body.body ?? "",
    });
    return NextResponse.json({ content }, { status: 201 });
  } catch (err) {
    logger.error({ err: (err as Error).message }, "create content failed");
    return NextResponse.json({ error: "internal error" }, { status: 500 });
  }
}
