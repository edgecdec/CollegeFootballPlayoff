import { NextRequest, NextResponse } from "next/server";
import { jsonError, requireUser } from "@/lib/api";
import { EVERYONE_POOL_ID } from "@/lib/db";
import { getPool, isMember } from "@/lib/pools";
import { loadPoolPredictions, rankPredictions } from "@/lib/leaderboard";
import { loadResults } from "@/lib/results";
import { maybeAutoSync } from "@/lib/espnSync";
import { isLocked } from "@/lib/lock";
import { finalTotalPoints } from "@/lib/scoring";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = requireUser(req);
  if (auth.error) return auth.error;
  const poolId = req.nextUrl.searchParams.get("pool") || EVERYONE_POOL_ID;
  const pool = getPool(poolId);
  if (!pool) return jsonError("Pool not found", 404);
  if (poolId !== EVERYONE_POOL_ID && !isMember(poolId, auth.user.id) && !auth.user.is_admin) {
    return jsonError("Join this pool to see its leaderboard", 403);
  }
  await maybeAutoSync();
  const results = loadResults();
  const locked = isLocked();
  const entries = rankPredictions(loadPoolPredictions(poolId), results).map((e) =>
    locked || e.username === auth.user.username ? e : { ...e, champion: null, tiebreaker: null });
  return NextResponse.json({ pool, entries, locked, finalTotal: finalTotalPoints(results) });
}
