import type { GameId, Picks, Seed, Slot } from "@/types";
import { GAME_BY_ID } from "@/lib/bracketData";
import { getGameTeams } from "@/lib/bracketEngine";

export const UPSET_BONUS = 1;

/** A correct pick earns the bonus when its seed number is higher than the opponent it actually beat. */
export function upsetBonusFor(gameId: GameId, winner: Seed, actualWinners: Picks): number {
  const opponent = getGameTeams(gameId, actualWinners).find((s) => s != null && s !== winner);
  return opponent != null && winner > opponent ? UPSET_BONUS : 0;
}

/** Every team that can still fill a slot, given final results and who is eliminated. */
export function possibleSeeds(slot: Slot, actualWinners: Picks, eliminated: Set<Seed>): Set<Seed> {
  if ("seed" in slot) return eliminated.has(slot.seed) ? new Set() : new Set([slot.seed]);
  const decided = actualWinners[slot.winnerOf];
  if (decided != null) return new Set([decided]);
  const feeder = GAME_BY_ID[slot.winnerOf];
  if (!feeder) return new Set();
  return new Set([
    ...possibleSeeds(feeder.slots[0], actualWinners, eliminated),
    ...possibleSeeds(feeder.slots[1], actualWinners, eliminated),
  ]);
}

/**
 * Upper bound for a pending pick: the bonus is still possible if any better seed
 * (lower number) could yet be the picked team's opponent in that game.
 */
export function upsetStillPossible(gameId: GameId, pick: Seed, actualWinners: Picks, eliminated: Set<Seed>): boolean {
  const game = GAME_BY_ID[gameId];
  if (!game) return false;
  const [a, b] = game.slots.map((s) => possibleSeeds(s, actualWinners, eliminated));
  const opponents = a.has(pick) ? b : b.has(pick) ? a : new Set<Seed>();
  return [...opponents].some((s) => s < pick);
}
