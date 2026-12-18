"use client";
import { useState } from "react";
import { Paper, Stack, Typography, TextField, MenuItem, Button, Chip } from "@mui/material";
import { getGameTeams } from "@/lib/bracketEngine";
import { TEAM_BY_SEED } from "@/lib/bracketData";
import type { Game, GameResult, Picks } from "@/types";

interface Props {
  game: Game;
  result: GameResult | undefined;
  actualWinners: Picks;
  onSave: (body: Record<string, unknown>) => Promise<void>;
}

export default function ResultEditor({ game, result, actualWinners, onSave }: Props) {
  const [a, b] = getGameTeams(game.id, actualWinners);
  const [winner, setWinner] = useState(result?.winnerSeed != null ? String(result.winnerSeed) : "");
  const [scoreA, setScoreA] = useState(result?.scoreA != null ? String(result.scoreA) : "");
  const [scoreB, setScoreB] = useState(result?.scoreB != null ? String(result.scoreB) : "");
  const ready = a != null && b != null;
  const name = (s: number | null) => (s != null ? `(${s}) ${TEAM_BY_SEED[s].name}` : "TBD");

  return (
    <Paper variant="outlined" sx={{ p: 1.5 }}>
      <Stack direction={{ xs: "column", md: "row" }} spacing={1} sx={{ alignItems: { md: "center" } }}>
        <div style={{ minWidth: 260, flexGrow: 1 }}>
          <Typography variant="subtitle2">{game.label}: {name(a)} vs {name(b)}</Typography>
          <Typography variant="caption" color="text.secondary">{new Date(game.kickoff).toLocaleString()}</Typography>
        </div>
        {result && <Chip size="small" label={`${result.status} · ${result.source}`} color={result.status === "final" ? "success" : "warning"} />}
        <TextField select size="small" label="Winner" value={winner} disabled={!ready} sx={{ minWidth: 180 }}
          onChange={(e) => setWinner(e.target.value)}>
          {[a, b].filter((s): s is number => s != null).map((s) => <MenuItem key={s} value={String(s)}>{name(s)}</MenuItem>)}
        </TextField>
        <TextField size="small" type="number" label={a != null ? TEAM_BY_SEED[a].abbreviation : "A"} value={scoreA}
          onChange={(e) => setScoreA(e.target.value)} sx={{ width: 90 }} disabled={!ready} />
        <TextField size="small" type="number" label={b != null ? TEAM_BY_SEED[b].abbreviation : "B"} value={scoreB}
          onChange={(e) => setScoreB(e.target.value)} sx={{ width: 90 }} disabled={!ready} />
        <Button variant="contained" size="small" disabled={!ready || !winner}
          onClick={() => onSave({ action: "set_result", gameId: game.id, winnerSeed: Number(winner), scoreA, scoreB })}>
          Save
        </Button>
        <Button size="small" color="error" disabled={!result}
          onClick={() => onSave({ action: "clear_result", gameId: game.id })}>
          Clear
        </Button>
      </Stack>
    </Paper>
  );
}
