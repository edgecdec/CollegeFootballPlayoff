export type Seed = number;
export type GameId = string;

export interface Team {
  seed: Seed;
  name: string;
  abbreviation: string;
  mascot: string;
  espnId: string;
  record: string;
}

export type Slot = { seed: Seed } | { winnerOf: GameId };

export interface Game {
  id: GameId;
  round: number;
  label: string;
  kickoff: string;
  venue: string;
  espnEventId: string;
  slots: [Slot, Slot];
}

export type Picks = Record<GameId, Seed>;

export type ResultSource = "espn" | "admin";
export type GameStatus = "scheduled" | "in_progress" | "final";

export interface GameResult {
  gameId: GameId;
  status: GameStatus;
  winnerSeed: Seed | null;
  scoreA: number | null;
  scoreB: number | null;
  detail: string | null;
  source: ResultSource;
  updatedAt: string;
}

export type Results = Record<GameId, GameResult>;

export interface User {
  id: string;
  username: string;
  is_admin: boolean;
}

export interface AuthUser {
  userId: string;
  username: string;
}

export interface Prediction {
  picks: Picks;
  tiebreaker: number | null;
  updatedAt: string | null;
}

export interface TournamentInfo {
  lockTime: string;
  locked: boolean;
  results: Results;
  pointsPerRound: number[];
}

export interface LeaderboardEntry {
  rank: number;
  username: string;
  score: number;
  maxPossible: number;
  correct: number;
  pickCount: number;
  champion: Seed | null;
  tiebreaker: number | null;
  roundScores: number[];
  upsetBonus: number;
}

export interface Pool {
  id: string;
  name: string;
  invite_code: string;
  created_by: string;
  creator_name: string;
  member_count: number;
}
