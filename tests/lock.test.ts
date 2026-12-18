import { describe, it, expect, afterEach } from "vitest";
import { isLocked, getLockTime, FIRST_KICKOFF } from "@/lib/lock";

const FIRST_GAME_KICKOFF = "2026-12-19T01:00:00Z";

describe("pick lock", () => {
  afterEach(() => { delete process.env.LOCK_TIME_OVERRIDE; });

  it("locks at the first first-round kickoff (Indiana at BYU, Dec 18 8pm ET)", () => {
    expect(FIRST_KICKOFF).toBe(FIRST_GAME_KICKOFF);
    expect(getLockTime()).toBe(FIRST_GAME_KICKOFF);
  });

  it("is open one second before kickoff and locked at kickoff", () => {
    expect(isLocked(new Date("2026-12-19T00:59:59Z"))).toBe(false);
    expect(isLocked(new Date(FIRST_GAME_KICKOFF))).toBe(true);
    expect(isLocked(new Date("2027-01-01T00:00:00Z"))).toBe(true);
  });

  it("honours LOCK_TIME_OVERRIDE for local testing", () => {
    process.env.LOCK_TIME_OVERRIDE = "2026-12-01T00:00:00Z";
    expect(isLocked(new Date("2026-12-02T00:00:00Z"))).toBe(true);
  });
});
