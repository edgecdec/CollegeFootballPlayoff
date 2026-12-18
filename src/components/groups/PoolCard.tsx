"use client";
import { useState } from "react";
import { Paper, Stack, Typography, Button, Tooltip } from "@mui/material";
import { ContentCopy } from "@mui/icons-material";
import type { Pool } from "@/types";

const EVERYONE = "everyone";
const COPIED_RESET_MS = 2000;

interface Props {
  pool: Pool;
  currentUserId: string;
  onLeave: (pool: Pool) => void;
  onDelete: (pool: Pool) => void;
}

export default function PoolCard({ pool, currentUserId, onLeave, onDelete }: Props) {
  const [copied, setCopied] = useState(false);
  const isEveryone = pool.id === EVERYONE;
  const inviteUrl = typeof window !== "undefined" ? `${window.location.origin}/join/${pool.invite_code}` : "";

  const copy = async () => {
    await navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), COPIED_RESET_MS);
  };

  return (
    <Paper variant="outlined" sx={{ p: 2 }}>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ alignItems: { sm: "center" } }}>
        <div style={{ flexGrow: 1 }}>
          <Typography variant="h6">{pool.name}</Typography>
          <Typography variant="body2" color="text.secondary">
            {pool.member_count} member{pool.member_count === 1 ? "" : "s"} · created by {pool.creator_name}
          </Typography>
          {!isEveryone && (
            <Typography variant="caption" color="text.secondary" sx={{ wordBreak: "break-all" }}>{inviteUrl}</Typography>
          )}
        </div>
        <Button size="small" variant="contained" href={`/leaderboard?pool=${encodeURIComponent(pool.id)}`}>Leaderboard</Button>
        {!isEveryone && (
          <Tooltip title={copied ? "Copied!" : "Copy invite link"}>
            <Button size="small" variant="outlined" startIcon={<ContentCopy />} onClick={copy}>Invite</Button>
          </Tooltip>
        )}
        {!isEveryone && pool.created_by !== currentUserId && (
          <Button size="small" color="warning" onClick={() => onLeave(pool)}>Leave</Button>
        )}
        {!isEveryone && pool.created_by === currentUserId && (
          <Button size="small" color="error" onClick={() => onDelete(pool)}>Delete</Button>
        )}
      </Stack>
    </Paper>
  );
}
