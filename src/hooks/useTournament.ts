"use client";
import { useCallback, useEffect, useState } from "react";
import type { TournamentInfo } from "@/types";

const REFRESH_MS = 60_000;

export function useTournament() {
  const [info, setInfo] = useState<TournamentInfo | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/results", { cache: "no-store" });
      if (res.ok) setInfo((await res.json()) as TournamentInfo);
    } catch { /* keep the last good copy */ }
  }, []);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, REFRESH_MS);
    return () => clearInterval(id);
  }, [refresh]);

  return { info, refresh };
}
