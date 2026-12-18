# CFP Bracket Picker

Pick the 2026-27 College Football Playoff bracket, join pools with friends, and track a
round-weighted leaderboard. A much simpler sibling of World Cup Predictions and March Madness.

Live at https://cfp.edgecdec.com

- 12-team bracket: seeds 1-4 have byes, 5-8 host 9-12 in the first round.
- Picks lock at the first kickoff, **Fri Dec 18, 2026, 8:00 PM ET** (Indiana at BYU), enforced server-side.
- Scoring per correct pick: First Round 1, Quarterfinals 2, Semifinals 4, Championship 8 (28 for a
  perfect bracket), plus +1 for each correct upset (the picked lower seed beat the better seed it
  played). Tiebreaker: title game total points.
- Results sync from ESPN's public scoreboard while games are on; admins can also enter them by hand.

## Run locally

```bash
npm install
npm run build
NODE_ENV=production JWT_SECRET=$(openssl rand -hex 32) COOKIE_INSECURE=1 node server.js   # http://127.0.0.1:3014
npm run dev   # dev mode
npx vitest run
```

`LOCK_TIME_OVERRIDE=2026-12-17T00:00:00Z` makes picks lock early so the post-lock views can be tested.
