/**
 * Channel publishers — send a piece of content out to a channel.
 *
 * - discord: works today (per-product webhook in product.channels.discordWebhook)
 * - facebook: Graph API — needs FB_PAGE_ACCESS_TOKEN + product.channels.fb (page id)
 * - line: OA broadcast — needs LINE_CHANNEL_ACCESS_TOKEN
 *
 * Each returns { ok, result } and never throws, so one bad post doesn't stall
 * the whole queue run.
 */

import { logger } from "@/backend/lib/logger";
import type { Product } from "@/shared/types/product";
import type { Content } from "@/shared/types/content";
import type { PostChannel } from "@/backend/models/post-queue.model";

export interface PublishResult {
  ok: boolean;
  result: string;
}

function messageText(content: Content): string {
  const parts = [content.title];
  if (content.brief) parts.push(content.brief);
  if (content.publishedUrl) parts.push(content.publishedUrl);
  return parts.join("\n");
}

async function toDiscord(product: Product, content: Content): Promise<PublishResult> {
  const url = product.channels?.discordWebhook;
  if (!url) return { ok: false, result: "no discordWebhook set for product" };
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ content: `📝 **${content.title}**\n${content.brief ?? ""}\n${content.publishedUrl ?? ""}`.slice(0, 1900) }),
    });
    return res.ok
      ? { ok: true, result: "posted to discord" }
      : { ok: false, result: `discord ${res.status}` };
  } catch (err) {
    return { ok: false, result: (err as Error).message };
  }
}

async function toFacebook(product: Product, content: Content): Promise<PublishResult> {
  const token = process.env.FB_PAGE_ACCESS_TOKEN;
  const pageId = product.channels?.fb;
  if (!token) return { ok: false, result: "FB_PAGE_ACCESS_TOKEN not configured" };
  if (!pageId) return { ok: false, result: "product.channels.fb (page id) not set" };
  try {
    const body = new URLSearchParams({ message: messageText(content), access_token: token });
    if (content.publishedUrl) body.set("link", content.publishedUrl);
    const res = await fetch(`https://graph.facebook.com/v21.0/${pageId}/feed`, {
      method: "POST",
      body,
    });
    const json = await res.json().catch(() => ({}));
    return res.ok
      ? { ok: true, result: `fb post ${json.id ?? "ok"}` }
      : { ok: false, result: `fb: ${json.error?.message ?? res.status}` };
  } catch (err) {
    return { ok: false, result: (err as Error).message };
  }
}

async function toLine(_product: Product, content: Content): Promise<PublishResult> {
  const token = process.env.LINE_CHANNEL_ACCESS_TOKEN;
  if (!token) return { ok: false, result: "LINE_CHANNEL_ACCESS_TOKEN not configured" };
  try {
    const res = await fetch("https://api.line.me/v2/bot/message/broadcast", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
      body: JSON.stringify({ messages: [{ type: "text", text: messageText(content).slice(0, 4900) }] }),
    });
    return res.ok
      ? { ok: true, result: "broadcast to line" }
      : { ok: false, result: `line ${res.status}` };
  } catch (err) {
    return { ok: false, result: (err as Error).message };
  }
}

export async function publish(
  channel: PostChannel,
  product: Product,
  content: Content,
): Promise<PublishResult> {
  const r =
    channel === "discord"
      ? await toDiscord(product, content)
      : channel === "fb"
        ? await toFacebook(product, content)
        : await toLine(product, content);
  if (!r.ok) logger.warn({ channel, product: product.key, result: r.result }, "publish failed");
  return r;
}
