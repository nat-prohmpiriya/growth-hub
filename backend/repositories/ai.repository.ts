/**
 * AI repository — wraps the Vercel AI SDK provider selection (mirrors mubazi).
 *
 * The Google provider reads GOOGLE_GENERATIVE_AI_API_KEY from env automatically.
 * Model is overridable via GROWTH_CONTENT_MODEL (default: cheap flash tier).
 */

import { google } from "@ai-sdk/google";
import type { LanguageModel } from "ai";

export function getContentModel(): LanguageModel {
  return google(process.env.GROWTH_CONTENT_MODEL ?? "gemini-3-flash-preview");
}
