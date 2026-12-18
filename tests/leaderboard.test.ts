import { describe, it, expect } from "vitest";
import { rankPredictions, type MemberPrediction } from "@/lib/leaderboard";
import type { GameResult, Results } from "@/types";

function final(gameId: string, winnerSeed: number, scoreA = 0, scoreB = 0): GameResult {
  return { gameId, status: "final", winnerSeed, scoreA, scoreB, detail: "Final", source: "admin", updatedAt: "" };
}

const member = (username: string, picks: Record<string, number>, tiebreaker: number | null = null): MemberPrediction =>
  ({ username, picks, tiebreaker });

describe("rankPredictions", () => {
  it("sorts by points (9-over-8 is an upset: 1 + 1 bonus) and shares rank on ties", () => {
    const results: Results = { "r1-8v9": final("r1-8v9", 9) };
    const ranked = rankPredictions([
      member("user-c", { "r1-8v9": 8 }),
      member("user-a", { "r1-8v9": 9 }),
      member("user-b", { "r1-8v9": 9 }),
    ], results);
    expect(ranked.map((e) => [e.username, e.rank, e.score])).toEqual([
      ["user-a", 1, 2], ["user-b", 1, 2], ["user-c", 3, 0],
    ]);
  });

  it("breaks ties on the title-game total once it is final", () => {
    const picks = { "r1-8v9": 8, "qf-peach": 1 };
    const results: Results = { "r1-8v9": final("r1-8v9", 8), final: final("final", 1, 30, 20) };
    const ranked = rankPredictions([member("far", picks, 70), member("close", picks, 48), member("none", picks)], results);
    expect(ranked.map((e) => [e.username, e.rank])).toEqual([["close", 1], ["far", 2], ["none", 3]]);
  });
});
