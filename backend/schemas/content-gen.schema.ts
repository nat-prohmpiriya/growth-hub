import { z } from "zod";

/** Structured output the LLM must return for a generated SEO draft. */
export const generatedDraftSchema = z.object({
  title: z.string().describe("SEO-friendly Thai H1 title, <= 60 chars, includes the keyword"),
  slug: z.string().describe("url slug in lowercase, hyphenated, ascii/thai ok"),
  metaDescription: z
    .string()
    .describe("Thai meta description, 120-160 chars, compelling, includes keyword"),
  outline: z.array(z.string()).describe("list of H2 section headings (Thai)"),
  bodyMarkdown: z
    .string()
    .describe("full article body in Thai markdown with the H2 sections, 500-900 words"),
});

export type GeneratedDraft = z.infer<typeof generatedDraftSchema>;
