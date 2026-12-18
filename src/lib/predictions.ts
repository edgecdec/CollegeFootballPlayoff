import { getDb } from "@/lib/db";
import { sanitizePicks } from "@/lib/bracketEngine";
import type { Picks, Prediction } from "@/types";

interface PredictionRow {
  picks: string;
  tiebreaker: number | null;
  updated_at: string;
}

export const MAX_TIEBREAKER = 200;

export function parsePicks(json: string): Picks {
  try {
    return sanitizePicks(JSON.parse(json));
  } catch {
    return {};
  }
}

export function getPrediction(userId: string): Prediction {
  const row = getDb().prepare("SELECT picks, tiebreaker, updated_at FROM predictions WHERE user_id = ?")
    .get(userId) as PredictionRow | undefined;
  if (!row) return { picks: {}, tiebreaker: null, updatedAt: null };
  return { picks: parsePicks(row.picks), tiebreaker: row.tiebreaker, updatedAt: row.updated_at };
}

export function savePrediction(userId: string, picks: Picks, tiebreaker: number | null): void {
  getDb().prepare(
    `INSERT INTO predictions (user_id, picks, tiebreaker, updated_at) VALUES (?, ?, ?, datetime('now'))
     ON CONFLICT(user_id) DO UPDATE SET picks = excluded.picks, tiebreaker = excluded.tiebreaker,
       updated_at = excluded.updated_at`,
  ).run(userId, JSON.stringify(picks), tiebreaker);
}

/** Accepts null/empty, otherwise an integer 0..MAX_TIEBREAKER. Returns undefined when invalid. */
export function parseTiebreaker(value: unknown): number | null | undefined {
  if (value === null || value === undefined || value === "") return null;
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(n) || n < 0 || n > MAX_TIEBREAKER) return undefined;
  return n;
}
