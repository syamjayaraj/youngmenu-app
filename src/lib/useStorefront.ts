import { useCallback, useEffect, useState } from "react";

import { storefront } from "./api";
import type { StorefrontMenu } from "./types";

const cache = new Map<string, { at: number; data: StorefrontMenu }>();

/** Loads a store's public menu, with a 60s in-memory cache so tab switches are instant. */
export function useStorefront(slug: string | null) {
  const [data, setData] = useState<StorefrontMenu | null>(slug ? cache.get(slug)?.data ?? null : null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async (force = false) => {
    if (!slug) return;
    await null; // keep state updates off the synchronous effect path
    const hit = cache.get(slug);
    if (!force && hit && Date.now() - hit.at < 60_000) { setData(hit.data); return; }
    setLoading(true); setError(null);
    try {
      const d = await storefront.menu(slug);
      cache.set(slug, { at: Date.now(), data: d });
      setData(d);
    } catch (e: any) {
      setError(e?.message ?? "Couldn't load the menu.");
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => { queueMicrotask(() => { void load(); }); }, [load]);
  return { data, error, loading, reload: () => load(true) };
}
