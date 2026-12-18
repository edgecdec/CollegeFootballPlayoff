import { describe, it, expect } from "vitest";
import { parseEspnEvent, type EspnEvent } from "@/lib/espnParse";
import { GAME_BY_ID } from "@/lib/bracketData";

const BYU = "252";
const INDIANA = "84";
const GEORGIA = "61";

function event(state: string, completed: boolean, home: [string, string, boolean], away: [string, string, boolean]): EspnEvent {
  return {
    id: "1",
    competitions: [{
      competitors: [
        { team: { id: home[0] }, score: home[1], winner: home[2] },
        { team: { id: away[0] }, score: away[1], winner: away[2] },
      ],
      status: { type: { state, completed, shortDetail: completed ? "Final" : "Q3 4:12" } },
    }],
  };
}

describe("parseEspnEvent", () => {
  const r1 = GAME_BY_ID["r1-8v9"];

  it("ignores games that haven't started", () => {
    expect(parseEspnEvent(r1, event("pre", false, [BYU, "0", false], [INDIANA, "0", false]), {})).toBeNull();
  });

  it("records live scores without a winner", () => {
    const r = parseEspnEvent(r1, event("in", false, [BYU, "14", false], [INDIANA, "10", false]), {});
    expect(r).toMatchObject({ status: "in_progress", winnerSeed: null, scoreA: 14, scoreB: 10 });
  });

  it("maps the final winner to its seed and orders scores by bracket slot", () => {
    const r = parseEspnEvent(r1, event("post", true, [BYU, "21", false], [INDIANA, "27", true]), {});
    expect(r).toMatchObject({ status: "final", winnerSeed: 9, scoreA: 21, scoreB: 27, source: "espn" });
  });

  it("refuses a feed whose teams don't match the bracket", () => {
    const qf = GAME_BY_ID["qf-peach"];
    const feed = event("post", true, [GEORGIA, "30", true], [BYU, "10", false]);
    expect(parseEspnEvent(qf, feed, { "r1-8v9": 9 })).toBeNull();
    expect(parseEspnEvent(qf, feed, {})).toBeNull();
    expect(parseEspnEvent(qf, feed, { "r1-8v9": 8 })).toMatchObject({ winnerSeed: 1 });
  });
});
