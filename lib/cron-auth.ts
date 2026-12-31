import "server-only";

/** Scheduled jobs: only the caller that holds CRON_SECRET. Without that setting, nobody. */
export function isCronCall(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  return !!secret && req.headers.get("authorization") === `Bearer ${secret}`;
}
