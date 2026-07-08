import { NextResponse } from "next/server";
import { postQueueRepository } from "@/backend/repositories/post-queue.repository";

type Ctx = { params: Promise<{ id: string }> };

/** DELETE /api/queue/:id — cancel a queued post. */
export async function DELETE(_req: Request, { params }: Ctx) {
  const { id } = await params;
  const ok = await postQueueRepository.remove(id);
  if (!ok) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
