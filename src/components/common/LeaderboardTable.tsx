"use client";
import { Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Typography, Box } from "@mui/material";
import TeamLogo from "@/components/bracket/TeamLogo";
import { TEAM_BY_SEED, ROUND_NAMES, GAMES } from "@/lib/bracketData";
import type { LeaderboardEntry } from "@/types";

interface Props {
  entries: LeaderboardEntry[];
  locked: boolean;
  currentUser: string;
}

const LOGO_SIZE = 20;

export default function LeaderboardTable({ entries, locked, currentUser }: Props) {
  return (
    <TableContainer component={Paper} variant="outlined">
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>#</TableCell>
            <TableCell>Player</TableCell>
            <TableCell align="right">Points</TableCell>
            <TableCell align="right">Max</TableCell>
            {ROUND_NAMES.map((r) => (
              <TableCell key={r} align="right" sx={{ display: { xs: "none", md: "table-cell" } }}>{r}</TableCell>
            ))}
            <TableCell align="right" sx={{ display: { xs: "none", md: "table-cell" } }}>Upsets</TableCell>
            <TableCell>{locked ? "Champion" : "Picks"}</TableCell>
            <TableCell align="right" sx={{ display: { xs: "none", sm: "table-cell" } }}>Tiebreaker</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {entries.map((e) => {
            const champ = e.champion != null ? TEAM_BY_SEED[e.champion] : null;
            const isMe = e.username === currentUser;
            return (
              <TableRow key={e.username} selected={isMe}>
                <TableCell>{e.rank}</TableCell>
                <TableCell>
                  {locked || isMe ? <a href={`/bracket/${encodeURIComponent(e.username)}`}>{e.username}</a> : e.username}
                </TableCell>
                <TableCell align="right"><strong>{e.score}</strong></TableCell>
                <TableCell align="right">{e.maxPossible}</TableCell>
                {e.roundScores.map((s, i) => (
                  <TableCell key={i} align="right" sx={{ display: { xs: "none", md: "table-cell" } }}>{s}</TableCell>
                ))}
                <TableCell align="right" sx={{ display: { xs: "none", md: "table-cell" } }}>
                  {e.upsetBonus ? `+${e.upsetBonus}` : 0}
                </TableCell>
                <TableCell>
                  {locked && champ ? (
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <TeamLogo team={champ} size={LOGO_SIZE} />
                      <Typography variant="body2">{champ.name}</Typography>
                    </Box>
                  ) : (
                    <Typography variant="body2" color="text.secondary">{e.pickCount}/{GAMES.length}</Typography>
                  )}
                </TableCell>
                <TableCell align="right" sx={{ display: { xs: "none", sm: "table-cell" } }}>{e.tiebreaker ?? "–"}</TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
