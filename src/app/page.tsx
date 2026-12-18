"use client";
import { useEffect, useState } from "react";
import { Container, Typography, Stack, Button, Paper, Box, Grid } from "@mui/material";
import { useAuth } from "@/hooks/useAuth";
import { useTournament } from "@/hooks/useTournament";
import AuthForm from "@/components/auth/AuthForm";
import CountdownTimer from "@/components/common/CountdownTimer";
import TeamLogo from "@/components/bracket/TeamLogo";
import { TEAMS, TOURNAMENT_NAME, ROUND_NAMES, DEFAULT_POINTS_PER_ROUND, GAMES } from "@/lib/bracketData";
import { countPicks } from "@/lib/bracketEngine";
import type { Prediction } from "@/types";

const RULES = [
  "12 teams: seeds 1-4 get first-round byes; 5-8 host 9-12 on campus.",
  "Pick every game from the first round to the national championship.",
  `Points per correct pick: ${ROUND_NAMES.map((r, i) => `${r} ${DEFAULT_POINTS_PER_ROUND[i]}`).join(", ")}.`,
  "+1 bonus for each correct upset: you picked the lower seed (higher number) and it beat the team it played.",
  "Tiebreaker: total points scored in the title game.",
  "Picks lock at the first kickoff. Other brackets are revealed then.",
];

function Field() {
  return (
    <Grid container spacing={1}>
      {TEAMS.map((t) => (
        <Grid key={t.seed} size={{ xs: 6, sm: 4, md: 3 }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
            <Typography variant="caption" color="text.secondary" sx={{ minWidth: 16 }}>{t.seed}</Typography>
            <TeamLogo team={t} />
            <Typography variant="body2" noWrap>{t.name}</Typography>
          </Stack>
        </Grid>
      ))}
    </Grid>
  );
}

export default function HomePage() {
  const { user, loading } = useAuth();
  const { info } = useTournament();
  const [picked, setPicked] = useState<number | null>(null);

  useEffect(() => {
    if (!user) return;
    fetch("/api/picks", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { prediction?: Prediction }) => setPicked(countPicks(d.prediction?.picks ?? {})))
      .catch(() => setPicked(null));
  }, [user]);

  if (loading) return null;

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Typography variant="h3" align="center" gutterBottom>🏈 {TOURNAMENT_NAME}</Typography>
      {info && <CountdownTimer targetDate={info.lockTime} label="Picks lock at the first kickoff" />}
      <Stack spacing={3} sx={{ mt: 2 }}>
        {user ? (
          <Paper variant="outlined" sx={{ p: 3, textAlign: "center" }}>
            <Typography variant="h6" gutterBottom>
              {picked === null ? "" : picked === GAMES.length ? "Your bracket is complete." : `You've picked ${picked} of ${GAMES.length} games.`}
            </Typography>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ justifyContent: "center" }}>
              <Button variant="contained" href="/bracket">{info?.locked ? "View my bracket" : "Make my picks"}</Button>
              <Button variant="outlined" href="/leaderboard">Leaderboard</Button>
              <Button variant="outlined" href="/groups">Pools &amp; invites</Button>
            </Stack>
          </Paper>
        ) : (
          <Box><AuthForm /></Box>
        )}
        <Paper variant="outlined" sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>How it works</Typography>
          <Box component="ul" sx={{ pl: 3, mb: 2 }}>
            {RULES.map((r) => <li key={r}><Typography variant="body2">{r}</Typography></li>)}
          </Box>
          <Typography variant="h6" gutterBottom>The field</Typography>
          <Field />
        </Paper>
      </Stack>
    </Container>
  );
}
