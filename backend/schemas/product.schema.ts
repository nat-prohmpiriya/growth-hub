import { z } from "zod";

export const productInputSchema = z.object({
  key: z
    .string()
    .min(1)
    .regex(/^[a-z0-9-]+$/, "key must be lowercase letters, numbers or dashes"),
  name: z.string().min(1),
  domain: z.string().min(1),
  siteUrl: z.string().min(1),
  channels: z
    .object({
      fb: z.string().optional(),
      line: z.string().optional(),
      discordWebhook: z.string().url().optional().or(z.literal("")),
    })
    .default({}),
  trendTerms: z.array(z.string().min(1)).default([]),
  active: z.boolean().default(true),
});

export type ProductInputParsed = z.infer<typeof productInputSchema>;
