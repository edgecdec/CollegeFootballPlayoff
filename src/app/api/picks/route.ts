import { NextRequest, NextResponse } from "next/server";
import { jsonError, readJson, requireUser } from "@/lib/api";
import { getPrediction, savePrediction, parseTiebreaker } from "@/lib/predictions";
import { sanitizePicks } from "@/lib/bracketEngine";
import { findUserByName } from "@/lib/users";
import { isLocked, getLockTime } from "@/lib/lock";

export async function GET(req: NextRequest) {
  const auth = requireUser(req);
  if (auth.error) return auth.error;
  const username = req.nextUrl.searchParams.get("username");
  if (!username || username.toLowerCase() === auth.user.username.toLowerCase()) {
    return NextResponse.json({ username: auth.user.username, prediction: getPrediction(auth.user.id) });
  }
  if (!isLocked()) return jsonError("Other brackets are hidden until picks lock", 403);
  const row = findUserByName(username);
  if (!row || row.is_hidden) return jsonError("User not found", 404);
  return NextResponse.json({ username: row.username, prediction: getPrediction(row.id) });
}

export async function PUT(req: NextRequest) {
  const auth = requireUser(req);
  if (auth.error) return auth.error;
  if (isLocked()) return jsonError(`Picks locked at ${getLockTime()}`, 403);
  const body = await readJson(req);
  if (!body) return jsonError("Expected a JSON body", 400);
  const tiebreaker = parseTiebreaker(body.tiebreaker);
  if (tiebreaker === undefined) return jsonError("Tiebreaker must be a whole number from 0 to 200", 400);
  const picks = sanitizePicks(body.picks);
  savePrediction(auth.user.id, picks, tiebreaker);
  return NextResponse.json({ ok: true, prediction: getPrediction(auth.user.id) });
}
