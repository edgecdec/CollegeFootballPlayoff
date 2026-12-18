import { describe, it, expect } from "vitest";
import { scorePicks } from "@/lib/scoring";
import type { GameResult, Picks, Results } from "@/types";

function final(gameId: string, winnerSeed: number): GameResult {
  return { gameId, status: "final", winnerSeed, scoreA: 0, scoreB: 0, detail: "Final", source: "admin", updatedAt: "" };
}
const results = (...rs: GameResult[]): Results => Object.fromEntries(rs.map((r) => [r.gameId, r]));

describe("upset bonus (+1 for a correct pick of the worse seed)", () => {
  it("adds +1 to a correct upset", () => {
    const s = scorePicks({ "r1-8v9": 9 }, results(final("r1-8v9", 9)));
    expect(s).toMatchObject({ score: 2, upsetBonus: 1, roundScores: [1, 0, 0, 0] });
  });

  it("adds nothing for a correct favorite", () => {
    expect(scorePicks({ "r1-8v9": 8 }, results(final("r1-8v9", 8)))).toMatchObject({ score: 1, upsetBonus: 0 });
  });

  it("gives a wrong upset pick nothing", () => {
    expect(scorePicks({ "r1-8v9": 9 }, results(final("r1-8v9", 8)))).toMatchObject({ score: 0, upsetBonus: 0 });
  });

  it("judges later rounds against the opponent actually played", () => {
    const r = results(final("r1-5v12", 12), final("qf-rose", 12), final("r1-8v9", 9), final("qf-peach", 9),
      final("sf-orange", 12), final("r1-7v10", 7), final("qf-fiesta", 2), final("r1-6v11", 6), final("qf-cotton", 3),
      final("sf-sugar", 3), final("final", 12));
    const picks: Picks = {
      "r1-5v12": 12, "qf-rose": 12, "r1-8v9": 9, "qf-peach": 9, "sf-orange": 12,
      "r1-7v10": 7, "qf-fiesta": 2, "r1-6v11": 6, "qf-cotton": 3, "sf-sugar": 3, final: 12,
    };
    const s = scorePicks(picks, r);
    // Upsets: 12>5, 12>4, 9>8, 9>1, 12>9 (Orange), 3>2 (Sugar), 12>3 (title). The rest are favorites.
    expect(s.upsetBonus).toBe(7);
    expect(s.score).toBe(28 + 7);
    expect(s.maxPossible).toBe(s.score);
  });

  it("is not an upset when the better seed number wins a later round", () => {
    const r = results(final("r1-8v9", 9), final("qf-peach", 1));
    expect(scorePicks({ "r1-8v9": 9, "qf-peach": 1 }, r)).toMatchObject({ score: 1 + 1 + 2, upsetBonus: 1 });
  });
});

describe("max possible with the upset bonus", () => {
  it("counts +1 for a pending pick that could still face a better seed", () => {
    expect(scorePicks({ "r1-8v9": 9 }, {}).maxPossible).toBe(2);
    expect(scorePicks({ "r1-5v12": 12, "qf-rose": 12 }, {}).maxPossible).toBe(1 + 1 + 2 + 1);
  });

  it("counts no bonus when every possible opponent is a worse seed", () => {
    expect(scorePicks({ "r1-8v9": 8 }, {}).maxPossible).toBe(1);
    expect(scorePicks({ "r1-8v9": 9, "qf-peach": 1 }, {}).maxPossible).toBe(1 + 1 + 2);
  });

  it("drops the bonus once the remaining opponent is known to be worse", () => {
    // 12 beat 5, then 4 lost to... nobody yet; pick 4 in the Rose Bowl now faces 12: no bonus possible for 4.
    expect(scorePicks({ "qf-rose": 4 }, results(final("r1-5v12", 12))).maxPossible).toBe(2);
    // Pick 12 in the Rose Bowl faces 4: bonus still possible.
    expect(scorePicks({ "r1-5v12": 12, "qf-rose": 12 }, results(final("r1-5v12", 12))).maxPossible).toBe(2 + 2 + 1);
  });
});
