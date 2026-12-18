"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { applyPick, sanitizePicks } from "@/lib/bracketEngine";
import { GAMES } from "@/lib/bracketData";
import type { Picks, Prediction, Seed } from "@/types";

export type SaveState = "idle" | "saving" | "saved" | "error";

/** Picks the lower (better) seed in every game, in round order. */
export function chalkPicks(): Picks {
  let picks: Picks = {};
  for (const game of [...GAMES].sort((a, b) => a.round - b.round)) {
    const seeds = game.slots.map((s) => ("seed" in s ? s.seed : picks[s.winnerOf])).filter((s): s is Seed => s != null);
    if (seeds.length === 2) picks = applyPick(picks, game.id, Math.min(...seeds));
  }
  return picks;
}

export function useBracketEditor(enabled: boolean) {
  const [picks, setPicks] = useState<Picks>({});
  const [tiebreaker, setTiebreaker] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [error, setError] = useState("");
  const latest = useRef({ picks, tiebreaker });
  latest.current = { picks, tiebreaker };

  useEffect(() => {
    if (!enabled) return;
    fetch("/api/picks", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { prediction?: Prediction }) => {
        setPicks(sanitizePicks(d.prediction?.picks));
        setTiebreaker(d.prediction?.tiebreaker != null ? String(d.prediction.tiebreaker) : "");
        setLoaded(true);
      })
      .catch(() => setError("Couldn't load your bracket"));
  }, [enabled]);

  const save = useCallback(async (nextPicks: Picks, nextTiebreaker: string) => {
    setSaveState("saving");
    setError("");
    try {
      const res = await fetch("/api/picks", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ picks: nextPicks, tiebreaker: nextTiebreaker === "" ? null : Number(nextTiebreaker) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      setSaveState("saved");
    } catch (e: unknown) {
      setSaveState("error");
      setError(e instanceof Error ? e.message : "Save failed");
    }
  }, []);

  const pick = useCallback((gameId: string, seed: Seed) => {
    const next = applyPick(latest.current.picks, gameId, seed);
    if (next === latest.current.picks) return;
    setPicks(next);
    save(next, latest.current.tiebreaker);
  }, [save]);

  const replaceAll = useCallback((next: Picks) => {
    setPicks(next);
    save(next, latest.current.tiebreaker);
  }, [save]);

  const commitTiebreaker = useCallback(() => {
    save(latest.current.picks, latest.current.tiebreaker);
  }, [save]);

  return { picks, tiebreaker, setTiebreaker, loaded, saveState, error, pick, replaceAll, commitTiebreaker };
}
