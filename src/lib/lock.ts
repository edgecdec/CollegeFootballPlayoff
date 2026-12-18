import { GAMES } from "@/lib/bracketData";

export const FIRST_KICKOFF = GAMES.map((g) => g.kickoff).sort()[0];

/** LOCK_TIME_OVERRIDE exists only so the lock can be exercised in local testing; a bad value is ignored. */
export function getLockTime(): string {
  const override = process.env.LOCK_TIME_OVERRIDE;
  return override && Number.isFinite(Date.parse(override)) ? override : FIRST_KICKOFF;
}

/** Fails closed: an unparseable lock time counts as locked. */
export function isLocked(now: Date = new Date(), lockTime: string = getLockTime()): boolean {
  const lockMs = Date.parse(lockTime);
  return !Number.isFinite(lockMs) || now.getTime() >= lockMs;
}
