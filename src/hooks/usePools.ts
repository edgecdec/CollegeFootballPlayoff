"use client";
import { useCallback, useEffect, useState } from "react";
import type { Pool } from "@/types";

export function usePools(enabled: boolean) {
  const [pools, setPools] = useState<Pool[]>([]);
  const [loaded, setLoaded] = useState(false);

  const refresh = useCallback(async () => {
    const res = await fetch("/api/groups", { cache: "no-store" });
    if (res.ok) setPools(((await res.json()) as { pools: Pool[] }).pools);
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (enabled) refresh().catch(() => setLoaded(true));
  }, [enabled, refresh]);

  return { pools, loaded, refresh };
}

export async function poolAction(body: Record<string, string>): Promise<{ ok: boolean; error?: string; pool?: Pool; pool_id?: string }> {
  const res = await fetch("/api/groups", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  return res.ok ? data : { ok: false, error: data.error || "Request failed" };
}
