import { getDb } from "@/lib/db";
import { GAMES } from "@/lib/bracketData";
import { getGameTeams } from "@/lib/bracketEngine";
import type { GameResult, GameStatus, Results, ResultSource } from "@/types";

interface ResultRow {
  game_id: string;
  status: GameStatus;
  winner_seed: number | null;
  score_a: number | null;
  score_b: number | null;
  detail: string | null;
  source: ResultSource;
  updated_at: string;
}

function toResult(row: ResultRow): GameResult {
  return {
    gameId: row.game_id,
    status: row.status,
    winnerSeed: row.winner_seed,
    scoreA: row.score_a,
    scoreB: row.score_b,
    detail: row.detail,
    source: row.source,
    updatedAt: row.updated_at,
  };
}

export function loadResults(): Results {
  const rows = getDb().prepare("SELECT * FROM game_results").all() as ResultRow[];
  return Object.fromEntries(rows.map((r) => [r.game_id, toResult(r)]));
}

export function saveResult(r: Omit<GameResult, "updatedAt">): void {
  getDb().prepare(
    `INSERT INTO game_results (game_id, status, winner_seed, score_a, score_b, detail, source, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
     ON CONFLICT(game_id) DO UPDATE SET status = excluded.status, winner_seed = excluded.winner_seed,
       score_a = excluded.score_a, score_b = excluded.score_b, detail = excluded.detail,
       source = excluded.source, updated_at = excluded.updated_at`,
  ).run(r.gameId, r.status, r.winnerSeed, r.scoreA, r.scoreB, r.detail, r.source);
}

export function deleteResult(gameId: string): void {
  getDb().prepare("DELETE FROM game_results WHERE game_id = ?").run(gameId);
}

/**
 * After an admin edit, drop later results whose winner can no longer be in that game
 * (e.g. a first-round winner was changed after the quarterfinal was recorded).
 */
export function pruneInconsistentResults(): string[] {
  const results = loadResults();
  const winners: Record<string, number> = {};
  const removed: string[] = [];
  for (const game of [...GAMES].sort((a, b) => a.round - b.round)) {
    const r = results[game.id];
    if (!r || r.status !== "final" || r.winnerSeed == null) continue;
    if (getGameTeams(game.id, winners).includes(r.winnerSeed)) {
      winners[game.id] = r.winnerSeed;
    } else {
      deleteResult(game.id);
      removed.push(game.id);
    }
  }
  return removed;
}
