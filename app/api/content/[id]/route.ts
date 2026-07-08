import { NextResponse } from "next/server";
import { contentRepository } from "@/backend/repositories/content.repository";
import type { ContentStatus } from "@/shared/types/content";

const STATUSES: ContentStatus[] = ["draft", "review", "published"];

type Ctx = { params: Promise<{ id: string }> };

/** PUT /api/content/:id — update fields and/or status. */
export async function PUT(req: Request, { params }: Ctx) {
  const { id } = await params;
  let body: {
    title?: string;
    brief?: string;
    body?: string;
    status?: string;
    publishedUrl?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  if (body.status && !STATUSES.includes(body.status as ContentStatus)) {
    return NextResponse.json({ error: "invalid status" }, { status: 422 });
  }

  const patch: Record<string, unknown> = {};
  if (body.title !== undefined) patch.title = body.title;
  if (body.brief !== undefined) patch.brief = body.brief;
  if (body.body !== undefined) patch.body = body.body;
  if (body.status !== undefined) patch.status = body.status;
  if (body.publishedUrl !== undefined) patch.publishedUrl = body.publishedUrl;

  const content = await contentRepository.update(id, patch);
  if (!content) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({ content });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const { id } = await params;
  const ok = await contentRepository.remove(id);
  if (!ok) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
