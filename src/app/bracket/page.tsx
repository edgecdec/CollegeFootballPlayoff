"use client";
import { Container, Typography, Alert, Stack, Button, Chip, CircularProgress, Box } from "@mui/material";
import { useAuth } from "@/hooks/useAuth";
import { useTournament } from "@/hooks/useTournament";
import { useBracketEditor, chalkPicks } from "@/hooks/useBracketEditor";
import AuthForm from "@/components/auth/AuthForm";
import BracketView from "@/components/bracket/BracketView";
import ChampionCard from "@/components/bracket/ChampionCard";
import CountdownTimer from "@/components/common/CountdownTimer";
import { countPicks, getChampion } from "@/lib/bracketEngine";
import { GAMES, TOURNAMENT_NAME } from "@/lib/bracketData";
import { isLocked } from "@/lib/lock";

const SAVE_LABELS = { idle: "", saving: "Saving…", saved: "Saved", error: "Not saved" } as const;
const SAVE_COLORS = { idle: "default", saving: "default", saved: "success", error: "error" } as const;

export default function BracketPage() {
  const { user, loading } = useAuth();
  const { info } = useTournament();
  const editor = useBracketEditor(!!user);

  if (loading) return null;
  if (!user) return <Container sx={{ py: 6 }}><AuthForm /></Container>;
  if (!info || !editor.loaded) return <Box sx={{ p: 6, textAlign: "center" }}><CircularProgress /></Box>;

  const locked = info.locked || isLocked(new Date(), info.lockTime);
  const picked = countPicks(editor.picks);

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <Stack direction={{ xs: "column", md: "row" }} spacing={2} sx={{ justifyContent: "space-between", mb: 2 }}>
        <div>
          <Typography variant="h4">My Bracket</Typography>
          <Typography color="text.secondary">
            {TOURNAMENT_NAME} · {picked}/{GAMES.length} picks
            {editor.saveState !== "idle" && (
              <Chip size="small" sx={{ ml: 1 }} label={SAVE_LABELS[editor.saveState]} color={SAVE_COLORS[editor.saveState]} />
            )}
          </Typography>
        </div>
        <CountdownTimer targetDate={info.lockTime} label="Picks lock at first kickoff" />
      </Stack>

      {editor.error && <Alert severity="error" sx={{ mb: 2 }}>{editor.error}</Alert>}
      {locked ? (
        <Alert severity="info" sx={{ mb: 2 }}>
          Picks are locked. Share your bracket: <a href={`/bracket/${encodeURIComponent(user.username)}`}>/bracket/{user.username}</a>
        </Alert>
      ) : (
        <Stack direction="row" spacing={1} sx={{ mb: 2, alignItems: "center", flexWrap: "wrap" }}>
          <Typography variant="body2" color="text.secondary" sx={{ mr: 1 }}>
            Click a team to advance it. Changes save automatically. +1 for each correct upset.
          </Typography>
          <Button size="small" variant="outlined" onClick={() => editor.replaceAll(chalkPicks())}>Fill with higher seeds</Button>
          <Button size="small" color="error" onClick={() => editor.replaceAll({})} disabled={picked === 0}>Clear</Button>
        </Stack>
      )}

      <Box sx={{ mb: 2 }}>
        <ChampionCard
          champion={getChampion(editor.picks)}
          tiebreaker={editor.tiebreaker}
          editable={!locked}
          onTiebreakerChange={editor.setTiebreaker}
          onTiebreakerCommit={editor.commitTiebreaker}
        />
      </Box>
      <BracketView
        picks={editor.picks}
        results={info.results}
        pointsPerRound={info.pointsPerRound}
        onPick={locked ? undefined : editor.pick}
      />
    </Container>
  );
}
