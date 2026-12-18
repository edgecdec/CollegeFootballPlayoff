import { NextResponse } from "next/server";
import { loadResults } from "@/lib/results";
import { maybeAutoSync, getLastSyncTime } from "@/lib/espnSync";
import { getLockTime, isLocked } from "@/lib/lock";
import { DEFAULT_POINTS_PER_ROUND } from "@/lib/bracketData";
import type { TournamentInfo } from "@/types";

export const dynamic = "force-dynamic";

export async function GET() {
  await maybeAutoSync();
  const info: TournamentInfo & { lastSync: string | null; serverTime: string } = {
    lockTime: getLockTime(),
    locked: isLocked(),
    results: loadResults(),
    pointsPerRound: [...DEFAULT_POINTS_PER_ROUND],
    lastSync: getLastSyncTime(),
    serverTime: new Date().toISOString(),
  };
  return NextResponse.json(info);
}
