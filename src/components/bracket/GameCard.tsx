"use client";
import { Paper, Stack, Typography } from "@mui/material";
import TeamButton, { type PickState } from "@/components/bracket/TeamButton";
import { getGameTeams } from "@/lib/bracketEngine";
import { GAME_BY_ID, TEAM_BY_SEED } from "@/lib/bracketData";
import type { Game, GameResult, Picks, Seed, Slot } from "@/types";

interface Props {
  game: Game;
  picks: Picks;
  actualWinners: Picks;
  result: GameResult | undefined;
  eliminated: Set<Seed>;
  onPick?: (gameId: string, seed: Seed) => void;
}

const KICKOFF_FORMAT: Intl.DateTimeFormatOptions = {
  weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short",
};

function placeholder(slot: Slot): string {
  if (!("winnerOf" in slot)) return "TBD";
  const feeder = GAME_BY_ID[slot.winnerOf];
  if (!feeder) return "TBD";
  const seeds = feeder.slots.map((s) => ("seed" in s ? TEAM_BY_SEED[s.seed]?.name : null));
  return seeds.every(Boolean) ? `Winner of ${seeds.join(" / ")}` : `Winner of ${feeder.label}`;
}

function stateFor(seed: Seed | null, pick: Seed | undefined, result: GameResult | undefined, eliminated: Set<Seed>): PickState {
  if (seed == null || seed !== pick) return "none";
  if (result?.status === "final") return result.winnerSeed === seed ? "correct" : "wrong";
  return eliminated.has(seed) ? "wrong" : "picked";
}

function actualLine(game: Game, result: GameResult | undefined, actualWinners: Picks): string | null {
  if (!result || result.status === "scheduled") return null;
  const [a, b] = getGameTeams(game.id, actualWinners);
  const nameA = a != null ? TEAM_BY_SEED[a].abbreviation : "?";
  const nameB = b != null ? TEAM_BY_SEED[b].abbreviation : "?";
  const scores = result.scoreA != null && result.scoreB != null ? ` ${result.scoreA}-${result.scoreB}` : "";
  return `${nameA} vs ${nameB}${scores} · ${result.detail ?? result.status}`;
}

export default function GameCard({ game, picks, actualWinners, result, eliminated, onPick }: Props) {
  const teams = getGameTeams(game.id, picks);
  const pick = picks[game.id];
  const actual = actualLine(game, result, actualWinners);
  return (
    <Paper variant="outlined" sx={{ p: 1 }}>
      <Typography variant="caption" color="text.secondary" component="div" noWrap>
        <strong>{game.label}</strong> · {new Date(game.kickoff).toLocaleString(undefined, KICKOFF_FORMAT)}
      </Typography>
      <Stack spacing={0.5} sx={{ mt: 0.5 }}>
        {teams.map((seed, i) => (
          <TeamButton
            key={i}
            seed={seed}
            state={stateFor(seed, pick, result, eliminated)}
            placeholder={placeholder(game.slots[i])}
            onClick={onPick && seed != null ? () => onPick(game.id, seed) : undefined}
          />
        ))}
      </Stack>
      {actual && (
        <Typography variant="caption" color={result?.status === "final" ? "text.secondary" : "warning.main"} component="div" sx={{ mt: 0.5 }}>
          {actual}
        </Typography>
      )}
    </Paper>
  );
}
