import type { Game, GameResult, GameStatus, Picks } from "@/types";
import { SEED_BY_ESPN_ID } from "@/lib/bracketData";
import { getGameTeams } from "@/lib/bracketEngine";

export interface EspnCompetitor {
  team?: { id?: string };
  score?: string;
  winner?: boolean;
}

export interface EspnEvent {
  id: string;
  competitions?: {
    competitors?: EspnCompetitor[];
    status?: { type?: { state?: string; completed?: boolean; shortDetail?: string } };
  }[];
}

const STATE_TO_STATUS: Record<string, GameStatus> = { pre: "scheduled", in: "in_progress", post: "final" };

function parseScore(s: string | undefined): number | null {
  if (s == null || s === "") return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/**
 * Turns one ESPN event into our result for `game`. Returns null when the
 * teams ESPN lists don't match the teams our bracket expects, so a bad
 * feed can never record a winner who isn't in the game.
 */
export function parseEspnEvent(game: Game, event: EspnEvent, knownWinners: Picks): Omit<GameResult, "updatedAt"> | null {
  const comp = event.competitions?.[0];
  const competitors = comp?.competitors ?? [];
  const statusType = comp?.status?.type;
  let status = STATE_TO_STATUS[statusType?.state ?? ""] ?? "scheduled";
  if (statusType?.completed) status = "final";
  if (status === "scheduled") return null;

  const [seedA, seedB] = getGameTeams(game.id, knownWinners);
  if (seedA == null || seedB == null) return null;

  const bySeed = new Map<number, EspnCompetitor>();
  for (const c of competitors) {
    const seed = SEED_BY_ESPN_ID[c.team?.id ?? ""];
    if (seed != null) bySeed.set(seed, c);
  }
  const a = bySeed.get(seedA);
  const b = bySeed.get(seedB);
  if (!a || !b) return null;

  let winnerSeed: number | null = null;
  if (status === "final") {
    winnerSeed = a.winner ? seedA : b.winner ? seedB : null;
    if (winnerSeed == null) return null;
  }
  return {
    gameId: game.id,
    status,
    winnerSeed,
    scoreA: parseScore(a.score),
    scoreB: parseScore(b.score),
    detail: statusType?.shortDetail ?? null,
    source: "espn",
  };
}
