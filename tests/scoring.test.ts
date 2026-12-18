import { describe, it, expect } from "vitest";
import { scorePicks, eliminatedSeeds, finalTotalPoints } from "@/lib/scoring";
import type { GameResult, Picks, Results } from "@/types";

const CHALK: Picks = {
  "r1-8v9": 8, "r1-5v12": 5, "r1-7v10": 7, "r1-6v11": 6,
  "qf-peach": 1, "qf-rose": 4, "qf-fiesta": 2, "qf-cotton": 3,
  "sf-orange": 1, "sf-sugar": 2, final: 1,
};
const MAX_TOTAL = 4 * 2 + 4 * 3 + 2 * 5 + 8;

function final(gameId: string, winnerSeed: number, scoreA = 0, scoreB = 0): GameResult {
  return { gameId, status: "final", winnerSeed, scoreA, scoreB, detail: "Final", source: "admin", updatedAt: "" };
}

function results(...rs: GameResult[]): Results {
  return Object.fromEntries(rs.map((r) => [r.gameId, r]));
}

describe("scorePicks", () => {
  it("is 0 with a full max before any games", () => {
    expect(scorePicks(CHALK, {})).toEqual({ score: 0, maxPossible: MAX_TOTAL, correct: 0, roundScores: [0, 0, 0, 0], upsetBonus: 0 });
  });

  it("weights rounds 2/3/5/8", () => {
    const r = results(final("r1-8v9", 8), final("qf-peach", 1), final("r1-5v12", 5), final("qf-rose", 4),
      final("sf-orange", 1));
    expect(scorePicks(CHALK, r).roundScores).toEqual([4, 6, 5, 0]);
  });

  it("adds round points and the upset bonus together", () => {
    expect(scorePicks({ "r1-5v12": 12 }, results(final("r1-5v12", 12)))).toMatchObject({ score: 3, upsetBonus: 1 });
  });

  it("ignores in-progress games", () => {
    const live: GameResult = { ...final("r1-8v9", 8), status: "in_progress", winnerSeed: null };
    expect(scorePicks(CHALK, results(live)).score).toBe(0);
  });
});

describe("max possible", () => {
  it("drops every future pick of an eliminated team", () => {
    const r = results(final("r1-8v9", 9));
    expect(eliminatedSeeds(r)).toEqual(new Set([8]));
    const picks: Picks = { ...CHALK, "qf-peach": 8, "sf-orange": 8, final: 8, "r1-8v9": 8 };
    const s = scorePicks(picks, r);
    expect(s.score).toBe(0);
    expect(s.maxPossible).toBe(MAX_TOTAL - 2 - 3 - 5 - 8);
  });

  it("counts a missing pick as zero", () => {
    expect(scorePicks({ "r1-8v9": 8 }, {}).maxPossible).toBe(2);
  });

  it("knocks out a bye team once it loses its quarterfinal", () => {
    const r = results(final("r1-8v9", 9), final("qf-peach", 9));
    expect(eliminatedSeeds(r)).toEqual(new Set([8, 1]));
    expect(scorePicks(CHALK, r).maxPossible).toBe(MAX_TOTAL - 2 - 3 - 5 - 8);
  });

  it("equals score when everything is decided", () => {
    const r = results(final("r1-8v9", 8), final("r1-5v12", 5), final("r1-7v10", 7), final("r1-6v11", 6),
      final("qf-peach", 1), final("qf-rose", 4), final("qf-fiesta", 2), final("qf-cotton", 3),
      final("sf-orange", 4), final("sf-sugar", 2), final("final", 2, 21, 24));
    const s = scorePicks(CHALK, r);
    expect(s.maxPossible).toBe(s.score);
    expect(s.score).toBe(4 * 2 + 4 * 3 + 5);
    expect(finalTotalPoints(r)).toBe(45);
  });
});
