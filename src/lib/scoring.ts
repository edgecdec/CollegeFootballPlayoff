import type { Picks, Results, Seed } from "@/types";
import { GAMES, DEFAULT_POINTS_PER_ROUND, ROUND_COUNT, FINAL_GAME_ID } from "@/lib/bracketData";
import { getGameTeams } from "@/lib/bracketEngine";
import { upsetBonusFor, upsetStillPossible, UPSET_BONUS } from "@/lib/upsets";

export interface ScoreSummary {
  score: number;
  maxPossible: number;
  correct: number;
  roundScores: number[];
  upsetBonus: number;
}

/** Winners of games that are final, keyed by game id. */
export function finalWinners(results: Results): Picks {
  const winners: Picks = {};
  for (const r of Object.values(results)) {
    if (r.status === "final" && r.winnerSeed != null) winners[r.gameId] = r.winnerSeed;
  }
  return winners;
}

export function eliminatedSeeds(results: Results): Set<Seed> {
  const winners = finalWinners(results);
  const out = new Set<Seed>();
  for (const game of GAMES) {
    const winner = winners[game.id];
    if (winner == null) continue;
    for (const seed of getGameTeams(game.id, winners)) {
      if (seed != null && seed !== winner) out.add(seed);
    }
  }
  return out;
}

export function scorePicks(
  picks: Picks,
  results: Results,
  pointsPerRound: readonly number[] = DEFAULT_POINTS_PER_ROUND,
): ScoreSummary {
  const winners = finalWinners(results);
  const eliminated = eliminatedSeeds(results);
  const roundScores = Array<number>(ROUND_COUNT).fill(0);
  let correct = 0;
  let pending = 0;
  let upsetBonus = 0;
  for (const game of GAMES) {
    const pick = picks[game.id];
    if (pick == null) continue;
    const points = pointsPerRound[game.round] ?? 0;
    const winner = winners[game.id];
    if (winner == null) {
      if (eliminated.has(pick)) continue;
      pending += points;
      if (upsetStillPossible(game.id, pick, winners, eliminated)) pending += UPSET_BONUS;
    } else if (winner === pick) {
      roundScores[game.round] += points;
      upsetBonus += upsetBonusFor(game.id, winner, winners);
      correct++;
    }
  }
  const score = roundScores.reduce((a, b) => a + b, 0) + upsetBonus;
  return { score, maxPossible: score + pending, correct, roundScores, upsetBonus };
}

/** Combined points in the title game, once it is final. Used for the tiebreaker. */
export function finalTotalPoints(results: Results): number | null {
  const r = results[FINAL_GAME_ID];
  if (!r || r.status !== "final" || r.scoreA == null || r.scoreB == null) return null;
  return r.scoreA + r.scoreB;
}
