import { NextResponse } from "next/server";
import { keywordRepository } from "@/backend/repositories/keyword.repository";
import type { KeywordStatus } from "@/shared/types/keyword";

const STATUSES: KeywordStatus[] = ["new", "watching", "targeted", "done"];

type Ctx = { params: Promise<{ id: string }> };

/** PATCH /api/keywords/:id  { status } — move a keyword along the pipeline. */
export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params;
  let status: unknown;
  try {
    const body = await req.json();
    status = body?.status;
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }
  if (!STATUSES.includes(status as KeywordStatus)) {
    return NextResponse.json({ error: "invalid status" }, { status: 422 });
  }
  const ok = await keywordRepository.updateStatus(id, status as KeywordStatus);
  if (!ok) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
