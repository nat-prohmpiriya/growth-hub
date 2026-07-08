import { cookies } from "next/headers";
import { AUTH_COOKIE } from "@/backend/lib/auth";

/**
 * Job endpoints are reachable two ways:
 *  - cron (SG2): `Authorization: Bearer <JOB_SECRET>`
 *  - dashboard button: the logged-in session cookie
 * Either is accepted. `/api/jobs/*` is excluded from the proxy gate so the
 * bearer path isn't redirected to /login — so we must check here.
 */
export async function isJobAuthorized(req: Request): Promise<boolean> {
  const secret = process.env.JOB_SECRET;
  const auth = req.headers.get("authorization");
  if (secret && auth === `Bearer ${secret}`) return true;

  const sessionSecret = process.env.SESSION_SECRET;
  const jar = await cookies();
  const session = jar.get(AUTH_COOKIE)?.value;
  if (sessionSecret && session === sessionSecret) return true;

  return false;
}
