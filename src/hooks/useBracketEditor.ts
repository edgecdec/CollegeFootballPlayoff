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
      .then(async (r) => {
        if (!r.ok) throw new Error("load failed");
        return (await r.json()) as { prediction?: Prediction };
      })
      .then((d) => {
        setPicks(sanitizePicks(d.prediction?.picks));
        setTiebreaker(d.prediction?.tiebreaker != null ? String(d.prediction.tiebreaker) : "");
        setLoaded(true);
      })
      .catch(() => setError("Couldn't load your bracket. Refresh to try again."));
  }, [enabled]);

  const inFlight = useRef(false);
  const dirty = useRef(false);

  /** One PUT at a time, always with the newest bracket, so an older save can't land last. */
  const save = useCallback(async () => {
    if (inFlight.current) { dirty.current = true; return; }
    inFlight.current = true;
    setSaveState("saving");
    setError("");
    try {
      do {
        dirty.current = false;
        const { picks: p, tiebreaker: t } = latest.current;
        const res = await fetch("/api/picks", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ picks: p, tiebreaker: t === "" ? null : Number(t) }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Save failed");
      } while (dirty.current);
      setSaveState("saved");
    } catch (e: unknown) {
      setSaveState("error");
      setError(e instanceof Error ? e.message : "Save failed");
    } finally {
      inFlight.current = false;
    }
  }, []);

  const pick = useCallback((gameId: string, seed: Seed) => {
    const next = applyPick(latest.current.picks, gameId, seed);
    if (next === latest.current.picks) return;
    latest.current = { ...latest.current, picks: next };
    setPicks(next);
    save();
  }, [save]);

  const replaceAll = useCallback((next: Picks) => {
    latest.current = { ...latest.current, picks: next };
    setPicks(next);
    save();
  }, [save]);

  const commitTiebreaker = useCallback(() => { save(); }, [save]);

  return { picks, tiebreaker, setTiebreaker, loaded, saveState, error, pick, replaceAll, commitTiebreaker };
}
