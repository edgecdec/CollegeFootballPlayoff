import { GAMES } from "@/lib/bracketData";
import { getMeta, setMeta } from "@/lib/db";
import { loadResults, saveResult } from "@/lib/results";
import { finalWinners } from "@/lib/scoring";
import { parseEspnEvent, type EspnEvent } from "@/lib/espnParse";

const SCOREBOARD_URL =
  "https://site.api.espn.com/apis/site/v2/sports/football/college-football/scoreboard?seasontype=3&week=1&groups=80&limit=300";
const SYNC_INTERVAL_MS = 60_000;
const FETCH_TIMEOUT_MS = 5_000;
const LAST_ATTEMPT_KEY = "espn_last_attempt";
const LAST_SUCCESS_KEY = "espn_last_success";
const GAMES_IN_ROUND_ORDER = [...GAMES].sort((a, b) => a.round - b.round);

export interface SyncReport {
  eventsSeen: number;
  updated: string[];
}

async function fetchEvents(): Promise<EspnEvent[]> {
  const res = await fetch(SCOREBOARD_URL, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS), cache: "no-store" });
  if (!res.ok) throw new Error(`ESPN scoreboard returned ${res.status}`);
  const data = (await res.json()) as { events?: EspnEvent[] };
  return data.events ?? [];
}

export async function syncFromEspn(): Promise<SyncReport> {
  setMeta(LAST_ATTEMPT_KEY, new Date().toISOString());
  const events = await fetchEvents();
  const byId = new Map(events.map((e) => [e.id, e]));
  const results = loadResults();
  const winners = finalWinners(results);
  const updated: string[] = [];
  for (const game of GAMES_IN_ROUND_ORDER) {
    const existing = results[game.id];
    if (existing?.source === "admin" || existing?.status === "final") continue;
    const event = byId.get(game.espnEventId);
    if (!event) continue;
    const parsed = parseEspnEvent(game, event, winners);
    if (!parsed) continue;
    saveResult(parsed);
    updated.push(game.id);
    if (parsed.winnerSeed != null) winners[game.id] = parsed.winnerSeed;
  }
  setMeta(LAST_SUCCESS_KEY, new Date().toISOString());
  return { eventsSeen: events.length, updated };
}

function hasGameAwaitingResult(now: number): boolean {
  const results = loadResults();
  return GAMES.some((g) => {
    const r = results[g.id];
    return Date.parse(g.kickoff) <= now && r?.status !== "final" && r?.source !== "admin";
  });
}

let inFlight: Promise<void> | null = null;

/** Called from read endpoints; at most one ESPN request a minute, and only while a game is live or unscored. */
export async function maybeAutoSync(): Promise<void> {
  if (process.env.ESPN_SYNC_DISABLED === "1") return;
  const now = Date.now();
  const lastAttempt = getMeta(LAST_ATTEMPT_KEY);
  if (lastAttempt && now - Date.parse(lastAttempt) < SYNC_INTERVAL_MS) return;
  if (!hasGameAwaitingResult(now)) return;
  if (!inFlight) {
    inFlight = syncFromEspn()
      .then(() => undefined)
      .catch((err: unknown) => console.error("ESPN auto-sync failed:", err))
      .finally(() => { inFlight = null; });
  }
  await inFlight;
}

export function getLastSyncTime(): string | null {
  return getMeta(LAST_SUCCESS_KEY);
}
