"use client";
import { Paper, Stack, TextField, Typography } from "@mui/material";
import { EmojiEvents } from "@mui/icons-material";
import TeamLogo from "@/components/bracket/TeamLogo";
import { TEAM_BY_SEED } from "@/lib/bracketData";
import type { Seed } from "@/types";

const MAX_TIEBREAKER = 200;
const CHAMPION_LOGO_SIZE = 48;

interface Props {
  champion: Seed | null;
  tiebreaker: string;
  editable: boolean;
  onTiebreakerChange?: (value: string) => void;
  onTiebreakerCommit?: () => void;
}

export default function ChampionCard({ champion, tiebreaker, editable, onTiebreakerChange, onTiebreakerCommit }: Props) {
  const team = champion != null ? TEAM_BY_SEED[champion] : null;
  return (
    <Paper variant="outlined" sx={{ p: 2 }}>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ alignItems: { sm: "center" } }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", flexGrow: 1 }}>
          <EmojiEvents color="secondary" fontSize="large" />
          {team ? <TeamLogo team={team} size={CHAMPION_LOGO_SIZE} /> : null}
          <div>
            <Typography variant="caption" color="text.secondary">Champion pick</Typography>
            <Typography variant="h6">{team ? `${team.name} ${team.mascot}` : "Not picked yet"}</Typography>
          </div>
        </Stack>
        <TextField
          label="Tiebreaker: title game total points"
          type="number"
          size="small"
          value={tiebreaker}
          disabled={!editable}
          onChange={(e) => onTiebreakerChange?.(e.target.value)}
          onBlur={() => onTiebreakerCommit?.()}
          slotProps={{ htmlInput: { min: 0, max: MAX_TIEBREAKER, inputMode: "numeric" } }}
          sx={{ minWidth: 260 }}
        />
      </Stack>
    </Paper>
  );
}
