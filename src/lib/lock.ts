import { GAMES } from "@/lib/bracketData";

export const FIRST_KICKOFF = GAMES.map((g) => g.kickoff).sort()[0];

/** LOCK_TIME_OVERRIDE exists only so the lock can be exercised in local testing. */
export function getLockTime(): string {
  return process.env.LOCK_TIME_OVERRIDE || FIRST_KICKOFF;
}

export function isLocked(now: Date = new Date(), lockTime: string = getLockTime()): boolean {
  return now.getTime() >= new Date(lockTime).getTime();
}
