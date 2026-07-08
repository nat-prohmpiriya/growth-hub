/** Fire-and-forget Discord webhook message. No-op if url is empty. */

import { logger } from "@/backend/lib/logger";

export async function sendDiscord(webhookUrl: string | undefined, content: string): Promise<void> {
  if (!webhookUrl) return;
  try {
    await fetch(webhookUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ content: content.slice(0, 1900) }),
    });
  } catch (err) {
    logger.warn({ err: (err as Error).message }, "discord webhook failed");
  }
}
