import { describe, it, expect } from "vitest";
import { applyPick, getGameTeams, sanitizePicks, isBracketComplete, getChampion } from "@/lib/bracketEngine";
import { GAMES } from "@/lib/bracketData";
import type { Picks } from "@/types";

const CHALK: Picks = {
  "r1-8v9": 8, "r1-5v12": 5, "r1-7v10": 7, "r1-6v11": 6,
  "qf-peach": 1, "qf-rose": 4, "qf-fiesta": 2, "qf-cotton": 3,
  "sf-orange": 1, "sf-sugar": 2, final: 1,
};

describe("bracket structure", () => {
  it("has 11 games with 4 byes into the quarterfinals", () => {
    expect(GAMES).toHaveLength(11);
    expect(getGameTeams("qf-peach", {})).toEqual([1, null]);
    expect(getGameTeams("qf-rose", {})).toEqual([4, null]);
    expect(getGameTeams("qf-fiesta", {})).toEqual([2, null]);
    expect(getGameTeams("qf-cotton", {})).toEqual([3, null]);
  });

  it("pairs 1/8/9 with 4/5/12 in the Orange Bowl and 2/7/10 with 3/6/11 in the Sugar Bowl", () => {
    expect(getGameTeams("sf-orange", CHALK)).toEqual([1, 4]);
    expect(getGameTeams("sf-sugar", CHALK)).toEqual([2, 3]);
    expect(getGameTeams("final", CHALK)).toEqual([1, 2]);
  });
});

describe("applyPick", () => {
  it("advances a first-round winner into its quarterfinal", () => {
    const picks = applyPick({}, "r1-8v9", 9);
    expect(getGameTeams("qf-peach", picks)).toEqual([1, 9]);
  });

  it("ignores a team that is not in the game", () => {
    expect(applyPick({}, "r1-8v9", 5)).toEqual({});
    expect(applyPick({}, "sf-orange", 1)).toEqual({});
  });

  it("clears later picks that depended on a changed pick", () => {
    let picks = applyPick({}, "r1-8v9", 9);
    picks = applyPick(picks, "qf-peach", 9);
    picks = applyPick(picks, "r1-5v12", 12);
    picks = applyPick(picks, "qf-rose", 12);
    picks = applyPick(picks, "sf-orange", 9);
    picks = applyPick(picks, "r1-8v9", 8);
    expect(picks["qf-peach"]).toBeUndefined();
    expect(picks["sf-orange"]).toBeUndefined();
    expect(picks["qf-rose"]).toBe(12);
  });

  it("keeps later picks when the changed pick doesn't affect them", () => {
    const picks = applyPick(CHALK, "r1-8v9", 9);
    expect(picks["qf-peach"]).toBe(1);
    expect(picks.final).toBe(1);
  });
});

describe("sanitizePicks", () => {
  it("keeps a full valid bracket", () => {
    expect(sanitizePicks(CHALK)).toEqual(CHALK);
    expect(isBracketComplete(CHALK)).toBe(true);
    expect(getChampion(CHALK)).toBe(1);
  });

  it("drops junk, unknown games and impossible picks", () => {
    const raw = { "r1-8v9": "8", "qf-peach": 9, bogus: 1, final: 12, "r1-5v12": 12.5 };
    expect(sanitizePicks(raw)).toEqual({});
    expect(sanitizePicks(null)).toEqual({});
    expect(sanitizePicks([1, 2])).toEqual({});
  });
});
