"use client";
import { useCallback, useEffect, useState } from "react";
import { Container, Typography, Stack, Button, Alert, Paper, Switch, FormControlLabel } from "@mui/material";
import { useAuth } from "@/hooks/useAuth";
import { useTournament } from "@/hooks/useTournament";
import ResultEditor from "@/components/admin/ResultEditor";
import { GAMES } from "@/lib/bracketData";
import { finalWinners } from "@/lib/scoring";

interface AdminUser { username: string; is_hidden: number; created_at: string }

async function post(body: Record<string, unknown>): Promise<{ ok: boolean; error?: string; report?: { updated: string[] } }> {
  const res = await fetch("/api/admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json();
  return res.ok ? data : { ok: false, error: data.error };
}

export default function AdminPage() {
  const { user, loading } = useAuth();
  const { info, refresh } = useTournament();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const loadAdmin = useCallback(async () => {
    const res = await fetch("/api/admin", { cache: "no-store" });
    if (!res.ok) return;
    const d = (await res.json()) as { users: AdminUser[]; lastSync: string | null };
    setUsers(d.users);
    setLastSync(d.lastSync);
  }, []);

  useEffect(() => { if (user?.is_admin) loadAdmin(); }, [user, loadAdmin]);

  if (loading) return null;
  if (!user?.is_admin) return <Container sx={{ py: 4 }}><Alert severity="error">Admins only.</Alert></Container>;

  const act = async (body: Record<string, unknown>) => {
    const res = await post(body);
    setMessage(res.ok
      ? { ok: true, text: res.report ? `Synced. Updated: ${res.report.updated.join(", ") || "nothing new"}` : "Saved" }
      : { ok: false, text: res.error || "Failed" });
    await Promise.all([refresh(), loadAdmin()]);
  };

  const winners = info ? finalWinners(info.results) : {};
  const ordered = [...GAMES].sort((x, y) => x.round - y.round || x.kickoff.localeCompare(y.kickoff));

  return (
    <Container maxWidth="lg" sx={{ py: 3 }}>
      <Typography variant="h4" gutterBottom>Admin</Typography>
      <Stack direction="row" spacing={2} sx={{ mb: 2, alignItems: "center" }}>
        <Button variant="contained" onClick={() => act({ action: "sync" })}>Sync from ESPN now</Button>
        <Typography variant="body2" color="text.secondary">
          Last successful sync: {lastSync ? new Date(lastSync).toLocaleString() : "never"} · lock {info ? new Date(info.lockTime).toLocaleString() : ""}
        </Typography>
      </Stack>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        ESPN results sync automatically while games are on. A result saved here is marked &quot;admin&quot; and sync won&apos;t overwrite it; clear it to hand the game back to ESPN.
      </Typography>
      {message && <Alert severity={message.ok ? "success" : "error"} sx={{ mb: 2 }}>{message.text}</Alert>}
      <Stack spacing={1} sx={{ mb: 4 }}>
        {info && ordered.map((g) => (
          <ResultEditor key={`${g.id}-${info.results[g.id]?.updatedAt ?? ""}`} game={g} result={info.results[g.id]} actualWinners={winners} onSave={act} />
        ))}
      </Stack>
      <Typography variant="h6" gutterBottom>Users ({users.length})</Typography>
      <Paper variant="outlined" sx={{ p: 2 }}>
        {users.map((u) => (
          <FormControlLabel key={u.username} sx={{ display: "flex" }} label={`${u.username} · hidden from leaderboards`}
            control={<Switch checked={!!u.is_hidden} onChange={(e) => act({ action: "set_hidden", username: u.username, hidden: e.target.checked })} />} />
        ))}
      </Paper>
    </Container>
  );
}
