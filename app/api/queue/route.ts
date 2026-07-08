import { NextResponse } from "next/server";
import { postQueueRepository } from "@/backend/repositories/post-queue.repository";
import type { PostChannel } from "@/backend/models/post-queue.model";
import { logger } from "@/backend/lib/logger";

const CHANNELS: PostChannel[] = ["fb", "line", "discord"];

/** GET /api/queue?productId=... — queue items for a product. */
export async function GET(req: Request) {
  const productId = new URL(req.url).searchParams.get("productId");
  if (!productId) return NextResponse.json({ error: "productId required" }, { status: 400 });
  try {
    const queue = await postQueueRepository.listByProduct(productId);
    return NextResponse.json({ queue });
  } catch (err) {
    logger.error({ err: (err as Error).message }, "list queue failed");
    return NextResponse.json({ error: "internal error" }, { status: 500 });
  }
}

/** POST /api/queue — schedule a post. Body: { productId, contentId, channel, scheduledAt }. */
export async function POST(req: Request) {
  let body: { productId?: string; contentId?: string; channel?: string; scheduledAt?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }
  const { productId, contentId, channel, scheduledAt } = body;
  if (!productId || !contentId || !channel || !scheduledAt) {
    return NextResponse.json(
      { error: "productId, contentId, channel, scheduledAt required" },
      { status: 400 },
    );
  }
  if (!CHANNELS.includes(channel as PostChannel)) {
    return NextResponse.json({ error: "invalid channel" }, { status: 422 });
  }
  const when = new Date(scheduledAt);
  if (Number.isNaN(when.getTime())) {
    return NextResponse.json({ error: "invalid scheduledAt" }, { status: 422 });
  }

  try {
    const item = await postQueueRepository.add({
      productId,
      contentId,
      channel: channel as PostChannel,
      scheduledAt: when,
    });
    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    logger.error({ err: (err as Error).message }, "add queue item failed");
    return NextResponse.json({ error: "internal error" }, { status: 500 });
  }
}
