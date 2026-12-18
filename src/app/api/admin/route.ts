import { NextRequest, NextResponse } from "next/server";
import { jsonError, readJson, requireAdmin, asString } from "@/lib/api";
import { GAME_BY_ID, FINAL_GAME_ID } from "@/lib/bracketData";
import { isLocked } from "@/lib/lock";
import { getGameTeams } from "@/lib/bracketEngine";
import { loadResults, saveResult, deleteResult, pruneInconsistentResults } from "@/lib/results";
import { finalWinners } from "@/lib/scoring";
import { syncFromEspn, getLastSyncTime } from "@/lib/espnSync";
import { getDb } from "@/lib/db";

const MAX_SCORE = 200;

function parseScore(value: unknown): number | null | undefined {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isInteger(n) && n >= 0 && n <= MAX_SCORE ? n : undefined;
}

export async function GET(req: NextRequest) {
  const auth = requireAdmin(req);
  if (auth.error) return auth.error;
  const users = getDb().prepare("SELECT username, is_hidden, created_at FROM users ORDER BY created_at").all();
  return NextResponse.json({ users, lastSync: getLastSyncTime() });
}

export async function POST(req: NextRequest) {
  const auth = requireAdmin(req);
  if (auth.error) return auth.error;
  const body = await readJson(req);
  if (!body) return jsonError("Expected a JSON body", 400);
  const action = asString(body.action);

  if (action === "sync") {
    try {
      return NextResponse.json({ ok: true, report: await syncFromEspn() });
    } catch (err: unknown) {
      return jsonError(err instanceof Error ? err.message : "Sync failed", 502);
    }
  }

  if (action === "set_hidden") {
    const hidden = body.hidden ? 1 : 0;
    const info = getDb().prepare("UPDATE users SET is_hidden = ? WHERE username = ?").run(hidden, asString(body.username));
    return info.changes ? NextResponse.json({ ok: true }) : jsonError("User not found", 404);
  }

  const gameId = asString(body.gameId);
  if (!GAME_BY_ID[gameId]) return jsonError("Unknown game", 400);

  if (action === "clear_result") {
    deleteResult(gameId);
    return NextResponse.json({ ok: true, removed: pruneInconsistentResults() });
  }

  if (action === "set_result") {
    if (!isLocked()) return jsonError("Results can only be entered after picks lock", 400);
    const teams = getGameTeams(gameId, finalWinners(loadResults()));
    const winnerSeed = Number(body.winnerSeed);
    if (!teams.includes(winnerSeed)) return jsonError("Winner must be one of the two teams in this game", 400);
    const scoreA = parseScore(body.scoreA);
    const scoreB = parseScore(body.scoreB);
    if (scoreA === undefined || scoreB === undefined) return jsonError(`Scores must be 0-${MAX_SCORE}`, 400);
    if (gameId === FINAL_GAME_ID && (scoreA === null || scoreB === null)) {
      return jsonError("Enter both scores for the title game; they decide the tiebreaker", 400);
    }
    saveResult({ gameId, status: "final", winnerSeed, scoreA, scoreB, detail: "Final", source: "admin" });
    return NextResponse.json({ ok: true, removed: pruneInconsistentResults() });
  }

  return jsonError("Invalid action", 400);
}
