"use client";
import { useMemo } from "react";
import { Box, Stack, Typography } from "@mui/material";
import GameCard from "@/components/bracket/GameCard";
import { ROUND_NAMES, gamesInRound } from "@/lib/bracketData";
import { eliminatedSeeds, finalWinners } from "@/lib/scoring";
import type { Picks, Results, Seed } from "@/types";

interface Props {
  picks: Picks;
  results: Results;
  pointsPerRound: number[];
  onPick?: (gameId: string, seed: Seed) => void;
}

const COLUMN_MIN_HEIGHT = 640;

export default function BracketView({ picks, results, pointsPerRound, onPick }: Props) {
  const eliminated = useMemo(() => eliminatedSeeds(results), [results]);
  const actualWinners = useMemo(() => finalWinners(results), [results]);
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", lg: "repeat(4, minmax(220px, 1fr))" },
        gap: 2,
      }}
    >
      {ROUND_NAMES.map((name, round) => (
        <Box key={name}>
          <Typography variant="overline" color="text.secondary" component="div">
            {name} · {pointsPerRound[round]} pt{pointsPerRound[round] === 1 ? "" : "s"} each
          </Typography>
          <Stack spacing={2} sx={{ justifyContent: "space-around", minHeight: { lg: COLUMN_MIN_HEIGHT } }}>
            {gamesInRound(round).map((game) => (
              <GameCard
                key={game.id}
                game={game}
                picks={picks}
                actualWinners={actualWinners}
                result={results[game.id]}
                eliminated={eliminated}
                onPick={onPick}
              />
            ))}
          </Stack>
        </Box>
      ))}
    </Box>
  );
}
