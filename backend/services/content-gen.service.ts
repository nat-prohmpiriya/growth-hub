/**
 * Content generation — turn a topic/keyword into a structured SEO draft via
 * Gemini. Returns the draft (not persisted); the caller saves it if wanted.
 */

import { generateObject } from "ai";
import { getContentModel } from "@/backend/repositories/ai.repository";
import { generatedDraftSchema, type GeneratedDraft } from "@/backend/schemas/content-gen.schema";
import { CONTENT_SYSTEM_PROMPT, buildContentPrompt } from "@/backend/prompts/content.prompt";
import { productRepository } from "@/backend/repositories/product.repository";
import { logger } from "@/backend/lib/logger";

export async function generateDraft(
  productId: string,
  topic: string,
): Promise<GeneratedDraft> {
  const product = await productRepository.getById(productId);
  if (!product) throw new Error("product not found");

  const { object } = await generateObject({
    model: getContentModel(),
    schema: generatedDraftSchema,
    system: CONTENT_SYSTEM_PROMPT,
    prompt: buildContentPrompt(product, topic),
  });

  logger.info({ product: product.key, topic }, "content draft generated");
  return object;
}
