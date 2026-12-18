"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Container, Typography, Button, Paper, Alert, CircularProgress, Stack } from "@mui/material";
import { useAuth } from "@/hooks/useAuth";
import { poolAction } from "@/hooks/usePools";
import AuthForm from "@/components/auth/AuthForm";
import type { Pool } from "@/types";

export default function JoinPoolPage() {
  const { code } = useParams<{ code: string }>();
  const router = useRouter();
  const { user, loading } = useAuth();
  const [pool, setPool] = useState<(Pool & { is_member: boolean }) | null>(null);
  const [error, setError] = useState("");
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    if (!user) return;
    fetch(`/api/groups?invite_code=${encodeURIComponent(code)}`, { cache: "no-store" })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Pool not found");
        setPool(d.pool);
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Pool not found"));
  }, [user, code]);

  if (loading) return null;
  if (!user) {
    return (
      <Container sx={{ py: 6 }}>
        <Alert severity="info" sx={{ maxWidth: 400, mx: "auto", mb: 2 }}>Log in or register to join this pool.</Alert>
        <AuthForm />
      </Container>
    );
  }

  const join = async () => {
    setJoining(true);
    const res = await poolAction({ action: "join", invite_code: code });
    if (!res.ok) { setError(res.error || "Couldn't join"); setJoining(false); return; }
    router.push(`/leaderboard?pool=${encodeURIComponent(res.pool_id ?? "")}`);
  };

  return (
    <Container maxWidth="sm" sx={{ py: 6 }}>
      <Paper variant="outlined" sx={{ p: 3, textAlign: "center" }}>
        {error && <Alert severity="error">{error}</Alert>}
        {!pool && !error && <CircularProgress />}
        {pool && (
          <Stack spacing={2} sx={{ alignItems: "center" }}>
            <Typography variant="h5">{pool.name}</Typography>
            <Typography color="text.secondary">{pool.member_count} members · created by {pool.creator_name}</Typography>
            {pool.is_member ? (
              <Button variant="contained" href={`/leaderboard?pool=${encodeURIComponent(pool.id)}`}>You&apos;re in. View leaderboard</Button>
            ) : (
              <Button variant="contained" onClick={join} disabled={joining}>Join pool</Button>
            )}
            <Button href="/bracket">Make my picks</Button>
          </Stack>
        )}
      </Paper>
    </Container>
  );
}
