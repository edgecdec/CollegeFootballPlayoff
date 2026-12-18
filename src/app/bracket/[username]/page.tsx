"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Container, Typography, Alert, Box, CircularProgress } from "@mui/material";
import { useAuth } from "@/hooks/useAuth";
import { useTournament } from "@/hooks/useTournament";
import AuthForm from "@/components/auth/AuthForm";
import BracketView from "@/components/bracket/BracketView";
import ChampionCard from "@/components/bracket/ChampionCard";
import { getChampion } from "@/lib/bracketEngine";
import { scorePicks } from "@/lib/scoring";
import type { Prediction } from "@/types";

export default function UserBracketPage() {
  const { username } = useParams<{ username: string }>();
  const { user, loading } = useAuth();
  const { info } = useTournament();
  const [data, setData] = useState<{ username: string; prediction: Prediction } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    fetch(`/api/picks?username=${encodeURIComponent(username)}`, { cache: "no-store" })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Couldn't load bracket");
        setData(d);
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Couldn't load bracket"));
  }, [user, username]);

  if (loading) return null;
  if (!user) return <Container sx={{ py: 6 }}><AuthForm /></Container>;
  if (error) return <Container sx={{ py: 4 }}><Alert severity="warning">{error}</Alert></Container>;
  if (!data || !info) return <Box sx={{ p: 6, textAlign: "center" }}><CircularProgress /></Box>;

  const { picks, tiebreaker } = data.prediction;
  const score = scorePicks(picks, info.results, info.pointsPerRound);
  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <Typography variant="h4">{data.username}&apos;s Bracket</Typography>
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        {score.score} points · max possible {score.maxPossible}
      </Typography>
      <Box sx={{ mb: 2 }}>
        <ChampionCard champion={getChampion(picks)} tiebreaker={tiebreaker != null ? String(tiebreaker) : ""} editable={false} />
      </Box>
      <BracketView picks={picks} results={info.results} pointsPerRound={info.pointsPerRound} />
    </Container>
  );
}
