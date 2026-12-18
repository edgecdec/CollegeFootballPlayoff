"use client";
import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Suspense } from "react";
import { Container, Typography, Alert, Stack, TextField, MenuItem, CircularProgress, Box } from "@mui/material";
import { useAuth } from "@/hooks/useAuth";
import { usePools } from "@/hooks/usePools";
import AuthForm from "@/components/auth/AuthForm";
import LeaderboardTable from "@/components/common/LeaderboardTable";
import { DEFAULT_POINTS_PER_ROUND, ROUND_NAMES } from "@/lib/bracketData";
import type { LeaderboardEntry } from "@/types";

const EVERYONE = "everyone";
const SCORING_TEXT = ROUND_NAMES.map((r, i) => `${r} ${DEFAULT_POINTS_PER_ROUND[i]}`).join(" · ");

function LeaderboardInner() {
  const { user, loading } = useAuth();
  const params = useSearchParams();
  const router = useRouter();
  const poolId = params.get("pool") || EVERYONE;
  const { pools } = usePools(!!user);
  const [data, setData] = useState<{ entries: LeaderboardEntry[]; locked: boolean; finalTotal: number | null } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    setData(null);
    setError("");
    fetch(`/api/leaderboard?pool=${encodeURIComponent(poolId)}`, { cache: "no-store" })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Couldn't load leaderboard");
        setData(d);
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Couldn't load leaderboard"));
  }, [user, poolId]);

  if (loading) return null;
  if (!user) return <Container sx={{ py: 6 }}><AuthForm /></Container>;

  return (
    <Container maxWidth="lg" sx={{ py: 3 }}>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ justifyContent: "space-between", mb: 2 }}>
        <div>
          <Typography variant="h4">Leaderboard</Typography>
          <Typography variant="body2" color="text.secondary">
            Points per correct pick: {SCORING_TEXT}. +1 bonus for each correct upset (lower seed beats higher seed).
          </Typography>
        </div>
        <TextField select size="small" label="Pool" value={poolId} sx={{ minWidth: 220 }}
          onChange={(e) => router.push(`/leaderboard?pool=${encodeURIComponent(e.target.value)}`)}>
          {pools.length === 0 && <MenuItem value={EVERYONE}>Everyone</MenuItem>}
          {pools.map((p) => <MenuItem key={p.id} value={p.id}>{p.name} ({p.member_count})</MenuItem>)}
        </TextField>
      </Stack>
      {data && !data.locked && (
        <Alert severity="info" sx={{ mb: 2 }}>Other players&apos; picks stay hidden until the first kickoff.</Alert>
      )}
      {data?.finalTotal != null && (
        <Alert severity="success" sx={{ mb: 2 }}>Title game total: {data.finalTotal} points (used for tiebreaks).</Alert>
      )}
      {error && <Alert severity="error">{error}</Alert>}
      {!data && !error && <Box sx={{ p: 6, textAlign: "center" }}><CircularProgress /></Box>}
      {data && <LeaderboardTable entries={data.entries} locked={data.locked} currentUser={user.username} />}
    </Container>
  );
}

export default function LeaderboardPage() {
  return <Suspense fallback={null}><LeaderboardInner /></Suspense>;
}
