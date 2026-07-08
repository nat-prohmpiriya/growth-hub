import { NextResponse } from "next/server";
import { productRepository } from "@/backend/repositories/product.repository";
import { productInputSchema } from "@/backend/schemas/product.schema";
import { logger } from "@/backend/lib/logger";

export async function GET() {
  try {
    const products = await productRepository.list();
    return NextResponse.json({ products });
  } catch (err) {
    logger.error({ err: (err as Error).message }, "list products failed");
    return NextResponse.json({ error: "internal error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  const parsed = productInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "validation failed", issues: parsed.error.issues },
      { status: 422 },
    );
  }

  try {
    const product = await productRepository.create(parsed.data);
    return NextResponse.json({ product }, { status: 201 });
  } catch (err) {
    const msg = (err as Error).message;
    // duplicate key on unique `key`
    if (msg.includes("E11000")) {
      return NextResponse.json({ error: "product key already exists" }, { status: 409 });
    }
    logger.error({ err: msg }, "create product failed");
    return NextResponse.json({ error: "internal error" }, { status: 500 });
  }
}
