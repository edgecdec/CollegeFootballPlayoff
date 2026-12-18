import type { GameId, Picks, Seed, Slot } from "@/types";
import { GAMES, GAME_BY_ID, FINAL_GAME_ID } from "@/lib/bracketData";

const GAMES_IN_ROUND_ORDER = [...GAMES].sort((a, b) => a.round - b.round);

export type GameTeams = [Seed | null, Seed | null];

export function resolveSlot(slot: Slot, winners: Picks): Seed | null {
  if ("seed" in slot) return slot.seed;
  return winners[slot.winnerOf] ?? null;
}

/** Teams playing in a game, given who won (or is picked to win) the feeder games. */
export function getGameTeams(gameId: GameId, winners: Picks): GameTeams {
  const game = GAME_BY_ID[gameId];
  if (!game) return [null, null];
  return [resolveSlot(game.slots[0], winners), resolveSlot(game.slots[1], winners)];
}

function isValidSeed(value: unknown): value is Seed {
  return typeof value === "number" && Number.isInteger(value);
}

/** Keeps only picks whose team can actually be in that game, in round order. */
export function sanitizePicks(raw: unknown): Picks {
  const input = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const clean: Picks = {};
  for (const game of GAMES_IN_ROUND_ORDER) {
    const pick = input[game.id];
    if (!isValidSeed(pick)) continue;
    if (getGameTeams(game.id, clean).includes(pick)) clean[game.id] = pick;
  }
  return clean;
}

/** Sets a winner and drops any later picks that no longer make sense. */
export function applyPick(picks: Picks, gameId: GameId, seed: Seed): Picks {
  if (!getGameTeams(gameId, picks).includes(seed)) return picks;
  return sanitizePicks({ ...picks, [gameId]: seed });
}

export function getChampion(picks: Picks): Seed | null {
  return picks[FINAL_GAME_ID] ?? null;
}

export function countPicks(picks: Picks): number {
  return GAMES.filter((g) => picks[g.id] != null).length;
}

export function isBracketComplete(picks: Picks): boolean {
  return countPicks(picks) === GAMES.length;
}
