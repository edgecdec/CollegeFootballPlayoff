import { getDb } from "@/lib/db";
import { parsePicks } from "@/lib/predictions";
import { scorePicks, finalTotalPoints } from "@/lib/scoring";
import { getChampion, countPicks } from "@/lib/bracketEngine";
import type { LeaderboardEntry, Picks, Results } from "@/types";

export interface MemberPrediction {
  username: string;
  picks: Picks;
  tiebreaker: number | null;
}

export function loadPoolPredictions(poolId: string): MemberPrediction[] {
  const rows = getDb().prepare(
    `SELECT u.username, p.picks, p.tiebreaker FROM pool_members m
     JOIN users u ON u.id = m.user_id AND u.is_hidden = 0
     LEFT JOIN predictions p ON p.user_id = u.id
     WHERE m.pool_id = ?`,
  ).all(poolId) as { username: string; picks: string | null; tiebreaker: number | null }[];
  return rows.map((r) => ({ username: r.username, picks: parsePicks(r.picks ?? "{}"), tiebreaker: r.tiebreaker }));
}

function tiebreakDistance(tiebreaker: number | null, actual: number | null): number {
  if (actual == null) return 0;
  return tiebreaker == null ? Number.MAX_SAFE_INTEGER : Math.abs(tiebreaker - actual);
}

/** Sorted by score, then title-game tiebreaker (once known), then max possible. Equal keys share a rank. */
export function rankPredictions(
  members: MemberPrediction[],
  results: Results,
  pointsPerRound?: readonly number[],
): LeaderboardEntry[] {
  const actualTotal = finalTotalPoints(results);
  const scored = members.map((m) => {
    const s = scorePicks(m.picks, results, pointsPerRound);
    return {
      entry: {
        rank: 0,
        username: m.username,
        score: s.score,
        maxPossible: s.maxPossible,
        correct: s.correct,
        pickCount: countPicks(m.picks),
        champion: getChampion(m.picks),
        tiebreaker: m.tiebreaker,
        roundScores: s.roundScores,
        upsetBonus: s.upsetBonus,
      },
      distance: tiebreakDistance(m.tiebreaker, actualTotal),
    };
  });
  scored.sort((a, b) =>
    b.entry.score - a.entry.score
    || a.distance - b.distance
    || b.entry.maxPossible - a.entry.maxPossible
    || a.entry.username.localeCompare(b.entry.username));
  scored.forEach((s, i) => {
    const prev = scored[i - 1];
    const tied = prev && prev.entry.score === s.entry.score && prev.distance === s.distance;
    s.entry.rank = tied ? prev.entry.rank : i + 1;
  });
  return scored.map((s) => s.entry);
}
