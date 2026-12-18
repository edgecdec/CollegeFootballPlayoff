# CFP Bracket Picker

## Overview

2026-27 College Football Playoff bracket picker: one bracket per user, pools with invite links, an
auto-joined "Everyone" pool, and a round-weighted leaderboard with max possible. Live at
https://cfp.edgecdec.com (port 3014, pm2 process `cfp`, `/var/www/CollegeFootballPlayoff` on the VPS).

## Stack

- Next.js 15 (App Router, all pages `'use client'`), MUI v7 + Emotion (theme tokens only)
- SQLite via better-sqlite3 (WAL) at `data/cfp.db` (override with `DB_PATH`)
- bcryptjs + JWT in an httpOnly cookie `token` (Secure in production)
- Custom `server.js`: binds 127.0.0.1, loads `.env`, verifies the GitHub push webhook and runs `deploy_webhook.sh`

## Commands

```bash
npx tsc --noEmit
npx next build
npx vitest run
npm run dev
```

## Key files

- `src/lib/bracketData.ts`: the field, the 11 games, kickoffs (UTC), ESPN event/team ids, points per round
- `src/lib/bracketEngine.ts`: resolve matchups from picks, apply a pick and drop invalid later picks, sanitize
- `src/lib/scoring.ts`: score, eliminated teams, max possible, title-game total
- `src/lib/upsets.ts`: +1 upset bonus (correct pick whose seed number is higher than the opponent it
  actually beat). Max possible adds it for a live pending pick if any better seed can still be its opponent
- `src/lib/lock.ts`: lock = earliest kickoff; `LOCK_TIME_OVERRIDE` env for local testing only
- `src/lib/espnSync.ts` + `espnParse.ts`: lazy ESPN sync (at most once a minute, only while a game has
  kicked off without a final result). Results entered in /admin are `source=admin` and never overwritten
- `src/lib/leaderboard.ts`: ranking (points, then tiebreaker once the title game is final, then max)

## Rules worth knowing

- Picks lock at the first kickoff; `PUT /api/picks` returns 403 after it. Other users' brackets and
  champion picks stay hidden until then.
- Admin: anyone listed in `ADMIN_USERNAMES`; if that's unset, the first registered user.
- Admins can hide a user from leaderboards (test accounts) on /admin.

## Code style

Same as WorldCupPredictions: files under ~150 lines, no `any`, MUI theme tokens (no hex outside the
theme), named UPPER_SNAKE constants, no comments unless explaining why.

## Deployment

- Push to `main` -> GitHub webhook -> `server.js` -> `deploy_webhook.sh`.
- The deploy waits for any FantasyFootball deploy, builds in its own systemd scope
  (`MemoryMax=1400M`, `MemorySwapMax=1536M`, oom_score_adj 1000) into `.next-build`, swaps it in, then
  `pm2 restart cfp`. It never touches other pm2 apps. Log: `/var/log/webhook_deploy_cfp.log`.
- Secrets live in `/var/www/CollegeFootballPlayoff/.env` (chmod 600, untracked). See `.env.example`.
- nginx: `/etc/nginx/sites-available/cfp.edgecdec.com`, TLS via certbot. `nginx -t` then `systemctl reload nginx`.
- SSH: `source ../WorldCupPredictions/.ralph/.server-env` for SSH_KEY, SSH_USER, SSH_HOST.
- Don't deploy right around a kickoff if it can wait.
