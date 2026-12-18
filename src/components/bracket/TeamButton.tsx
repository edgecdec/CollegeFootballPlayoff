"use client";
import { ButtonBase, Box, Typography } from "@mui/material";
import { CheckCircle, Cancel } from "@mui/icons-material";
import TeamLogo from "@/components/bracket/TeamLogo";
import { TEAM_BY_SEED } from "@/lib/bracketData";
import type { Seed } from "@/types";

export type PickState = "none" | "picked" | "correct" | "wrong";

interface Props {
  seed: Seed | null;
  state: PickState;
  placeholder: string;
  onClick?: () => void;
}

const STATE_COLORS: Record<PickState, string> = {
  none: "transparent",
  picked: "primary.main",
  correct: "success.main",
  wrong: "error.main",
};

export default function TeamButton({ seed, state, placeholder, onClick }: Props) {
  const team = seed != null ? TEAM_BY_SEED[seed] : null;
  const clickable = !!onClick && !!team;
  return (
    <ButtonBase
      onClick={clickable ? onClick : undefined}
      disabled={!clickable}
      aria-pressed={state !== "none"}
      sx={{
        width: "100%",
        justifyContent: "flex-start",
        gap: 1,
        px: 1,
        py: 0.75,
        borderRadius: 1,
        border: 2,
        borderColor: STATE_COLORS[state],
        bgcolor: state === "none" ? "action.hover" : "action.selected",
        transition: "background-color 120ms",
        "&:hover": clickable ? { bgcolor: "action.focus" } : undefined,
        animation: state === "picked" ? "pickPulse 200ms ease-out" : undefined,
      }}
    >
      {team ? (
        <>
          <Typography variant="caption" color="text.secondary" sx={{ minWidth: 16, textAlign: "right" }}>
            {team.seed}
          </Typography>
          <TeamLogo team={team} />
          <Box sx={{ flexGrow: 1, textAlign: "left", minWidth: 0 }}>
            <Typography
              variant="body2"
              fontWeight={state === "none" ? 400 : 700}
              noWrap
              sx={{ textDecoration: state === "wrong" ? "line-through" : "none" }}
            >
              {team.name}
            </Typography>
            <Typography variant="caption" color="text.secondary">{team.record}</Typography>
          </Box>
          {state === "correct" && <CheckCircle fontSize="small" color="success" />}
          {state === "wrong" && <Cancel fontSize="small" color="error" />}
        </>
      ) : (
        <Typography variant="body2" color="text.disabled" sx={{ py: 0.75, pl: 3 }}>{placeholder}</Typography>
      )}
    </ButtonBase>
  );
}
