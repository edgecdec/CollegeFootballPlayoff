"use client";
import { useState } from "react";
import { Container, Typography, Stack, TextField, Button, Alert, Paper } from "@mui/material";
import { useAuth } from "@/hooks/useAuth";
import { usePools, poolAction } from "@/hooks/usePools";
import AuthForm from "@/components/auth/AuthForm";
import PoolCard from "@/components/groups/PoolCard";
import type { Pool } from "@/types";

const MAX_POOL_NAME_LENGTH = 50;

export default function PoolsPage() {
  const { user, loading } = useAuth();
  const { pools, refresh } = usePools(!!user);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (loading) return null;
  if (!user) return <Container sx={{ py: 6 }}><AuthForm /></Container>;

  const run = async (body: Record<string, string>) => {
    setBusy(true);
    setError("");
    const res = await poolAction(body);
    if (!res.ok) setError(res.error || "Something went wrong");
    await refresh();
    setBusy(false);
    return res.ok;
  };

  const create = async () => {
    if (await run({ action: "create", name: name.trim() })) setName("");
  };
  const leave = (p: Pool) => { if (confirm(`Leave ${p.name}?`)) run({ action: "leave", pool_id: p.id }); };
  const remove = (p: Pool) => { if (confirm(`Delete ${p.name} for everyone in it?`)) run({ action: "delete", pool_id: p.id }); };

  return (
    <Container maxWidth="md" sx={{ py: 3 }}>
      <Typography variant="h4" gutterBottom>Pools</Typography>
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        Everyone is in the Everyone pool. Create a pool and send the invite link to friends; your one bracket counts in every pool you join.
      </Typography>
      <Paper variant="outlined" sx={{ p: 2, mb: 3 }}>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
          <TextField size="small" label="New pool name" value={name} fullWidth
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && name.trim() && create()}
            slotProps={{ htmlInput: { maxLength: MAX_POOL_NAME_LENGTH } }} />
          <Button variant="contained" onClick={create} disabled={busy || !name.trim()}>Create pool</Button>
        </Stack>
      </Paper>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <Stack spacing={2}>
        {pools.map((p) => <PoolCard key={p.id} pool={p} currentUserId={user.id} onLeave={leave} onDelete={remove} />)}
      </Stack>
    </Container>
  );
}
