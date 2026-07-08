import { NextResponse } from "next/server";
import { competitorRepository } from "@/backend/repositories/competitor.repository";

type Ctx = { params: Promise<{ id: string }> };

/** GET /api/competitors/:id/... — snapshot history for a competitor. */
export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params;
  const snapshots = await competitorRepository.listSnapshots(id);
  return NextResponse.json({ snapshots });
}

/** DELETE /api/competitors/:id — remove competitor + its snapshots. */
export async function DELETE(_req: Request, { params }: Ctx) {
  const { id } = await params;
  const ok = await competitorRepository.remove(id);
  if (!ok) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
