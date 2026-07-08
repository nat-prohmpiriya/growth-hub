import { NextResponse } from "next/server";
import { generateDraft } from "@/backend/services/content-gen.service";
import { logger } from "@/backend/lib/logger";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** POST /api/content/generate  { productId, topic } → structured draft (not saved). */
export async function POST(req: Request) {
  let productId = "";
  let topic = "";
  try {
    const body = await req.json();
    productId = String(body?.productId ?? "");
    topic = String(body?.topic ?? "").trim();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }
  if (!productId || !topic) {
    return NextResponse.json({ error: "productId and topic required" }, { status: 400 });
  }

  try {
    const draft = await generateDraft(productId, topic);
    return NextResponse.json({ draft });
  } catch (err) {
    const msg = (err as Error).message;
    logger.error({ err: msg }, "content generate failed");
    // surface a clearer hint when the API key is missing
    const hint = /api key|GOOGLE_GENERATIVE_AI_API_KEY|API_KEY/i.test(msg)
      ? "Gemini API key missing/invalid — set GOOGLE_GENERATIVE_AI_API_KEY in .env.local"
      : msg;
    return NextResponse.json({ error: hint }, { status: 500 });
  }
}
