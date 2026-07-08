/**
 * Dead-simple single-admin auth for an internal tool behind Tailscale.
 *
 * - Login compares the submitted password to ADMIN_PASSWORD.
 * - On success we set an httpOnly cookie holding SESSION_SECRET.
 * - Middleware/guards just check cookie value === SESSION_SECRET.
 *
 * The cookie never contains the password. Good enough for a tool that is not
 * even exposed to the public internet; not meant for multi-user.
 */

export const AUTH_COOKIE = "gh_session";

export function getSessionSecret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s) throw new Error("SESSION_SECRET is not set");
  return s;
}

export function checkPassword(password: string): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) throw new Error("ADMIN_PASSWORD is not set");
  return password === expected;
}
