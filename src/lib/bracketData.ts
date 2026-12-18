import type { Game, Team } from "@/types";

export const TOURNAMENT_NAME = "2026-27 College Football Playoff";

export const ROUND_NAMES = ["First Round", "Quarterfinals", "Semifinals", "Championship"] as const;
export const ROUND_COUNT = ROUND_NAMES.length;
export const DEFAULT_POINTS_PER_ROUND = [1, 2, 4, 8] as const;

export const TEAMS: Team[] = [
  { seed: 1, name: "Georgia", abbreviation: "UGA", mascot: "Bulldogs", espnId: "61", record: "12-1" },
  { seed: 2, name: "Utah", abbreviation: "UTAH", mascot: "Utes", espnId: "254", record: "13-0" },
  { seed: 3, name: "Notre Dame", abbreviation: "ND", mascot: "Fighting Irish", espnId: "87", record: "11-1" },
  { seed: 4, name: "Wake Forest", abbreviation: "WAKE", mascot: "Demon Deacons", espnId: "154", record: "12-1" },
  { seed: 5, name: "Texas", abbreviation: "TEX", mascot: "Longhorns", espnId: "251", record: "10-3" },
  { seed: 6, name: "Tennessee", abbreviation: "TENN", mascot: "Volunteers", espnId: "2633", record: "10-2" },
  { seed: 7, name: "Miami", abbreviation: "MIA", mascot: "Hurricanes", espnId: "2390", record: "11-2" },
  { seed: 8, name: "BYU", abbreviation: "BYU", mascot: "Cougars", espnId: "252", record: "10-2" },
  { seed: 9, name: "Indiana", abbreviation: "IU", mascot: "Hoosiers", espnId: "84", record: "11-2" },
  { seed: 10, name: "Texas Tech", abbreviation: "TTU", mascot: "Red Raiders", espnId: "2641", record: "11-2" },
  { seed: 11, name: "Iowa", abbreviation: "IOWA", mascot: "Hawkeyes", espnId: "2294", record: "10-2" },
  { seed: 12, name: "Boise State", abbreviation: "BOIS", mascot: "Broncos", espnId: "68", record: "11-2" },
];

// Kickoffs from ESPN's scoreboard API and the CFP schedule, stored in UTC.
// Order within each round follows the bracket so feeder games line up.
export const GAMES: Game[] = [
  { id: "r1-8v9", round: 0, label: "First Round", kickoff: "2026-12-19T01:00:00Z", venue: "Provo, UT", espnEventId: "401874295", slots: [{ seed: 8 }, { seed: 9 }] },
  { id: "r1-5v12", round: 0, label: "First Round", kickoff: "2026-12-19T20:30:00Z", venue: "Austin, TX", espnEventId: "401874297", slots: [{ seed: 5 }, { seed: 12 }] },
  { id: "r1-7v10", round: 0, label: "First Round", kickoff: "2026-12-20T00:30:00Z", venue: "Miami Gardens, FL", espnEventId: "401874298", slots: [{ seed: 7 }, { seed: 10 }] },
  { id: "r1-6v11", round: 0, label: "First Round", kickoff: "2026-12-19T17:00:00Z", venue: "Knoxville, TN", espnEventId: "401874296", slots: [{ seed: 6 }, { seed: 11 }] },
  { id: "qf-peach", round: 1, label: "Peach Bowl", kickoff: "2027-01-01T21:00:00Z", venue: "Atlanta, GA", espnEventId: "401874342", slots: [{ seed: 1 }, { winnerOf: "r1-8v9" }] },
  { id: "qf-rose", round: 1, label: "Rose Bowl", kickoff: "2027-01-02T01:00:00Z", venue: "Pasadena, CA", espnEventId: "401874321", slots: [{ seed: 4 }, { winnerOf: "r1-5v12" }] },
  { id: "qf-fiesta", round: 1, label: "Fiesta Bowl", kickoff: "2026-12-31T00:30:00Z", venue: "Glendale, AZ", espnEventId: "401874299", slots: [{ seed: 2 }, { winnerOf: "r1-7v10" }] },
  { id: "qf-cotton", round: 1, label: "Cotton Bowl", kickoff: "2027-01-01T17:00:00Z", venue: "Arlington, TX", espnEventId: "401874320", slots: [{ seed: 3 }, { winnerOf: "r1-6v11" }] },
  { id: "sf-orange", round: 2, label: "Orange Bowl", kickoff: "2027-01-15T00:30:00Z", venue: "Miami Gardens, FL", espnEventId: "401874300", slots: [{ winnerOf: "qf-peach" }, { winnerOf: "qf-rose" }] },
  { id: "sf-sugar", round: 2, label: "Sugar Bowl", kickoff: "2027-01-16T00:30:00Z", venue: "New Orleans, LA", espnEventId: "401874301", slots: [{ winnerOf: "qf-fiesta" }, { winnerOf: "qf-cotton" }] },
  { id: "final", round: 3, label: "National Championship", kickoff: "2027-01-26T00:30:00Z", venue: "Las Vegas, NV", espnEventId: "401874322", slots: [{ winnerOf: "sf-orange" }, { winnerOf: "sf-sugar" }] },
];

export const FINAL_GAME_ID = "final";

export const GAME_BY_ID: Record<string, Game> = Object.fromEntries(GAMES.map((g) => [g.id, g]));
export const TEAM_BY_SEED: Record<number, Team> = Object.fromEntries(TEAMS.map((t) => [t.seed, t]));
export const SEED_BY_ESPN_ID: Record<string, number> = Object.fromEntries(TEAMS.map((t) => [t.espnId, t.seed]));

export function gamesInRound(round: number): Game[] {
  return GAMES.filter((g) => g.round === round);
}

export function teamLogoUrl(team: Team): string {
  return `https://a.espncdn.com/i/teamlogos/ncaa/500/${team.espnId}.png`;
}
