import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { customerAuth } from "../lib/api";
import type { CustomerAccount, MenuItem, ModifierOption, PublicOrder } from "../lib/types";

/* ---------- session (customer account) ---------- */

const secure = {
  getItem: async (k: string) => (Platform.OS === "web" ? AsyncStorage.getItem(k) : SecureStore.getItemAsync(k)),
  setItem: async (k: string, v: string) => (Platform.OS === "web" ? AsyncStorage.setItem(k, v) : SecureStore.setItemAsync(k, v)),
  removeItem: async (k: string) => (Platform.OS === "web" ? AsyncStorage.removeItem(k) : SecureStore.deleteItemAsync(k)),
};

interface SessionState {
  accessToken: string | null;
  refreshToken: string | null;
  account: CustomerAccount | null;
  setSession: (s: { accessToken: string; refreshToken: string; account: CustomerAccount }) => void;
  setAccount: (a: CustomerAccount) => void;
  refresh: () => Promise<string | null>;
  signOut: () => Promise<void>;
}

export const useSession = create<SessionState>()(
  persist(
    (set, get) => ({
      accessToken: null,
      refreshToken: null,
      account: null,
      setSession: (s) => set({ accessToken: s.accessToken, refreshToken: s.refreshToken, account: s.account }),
      setAccount: (account) => set({ account }),
      refresh: async () => {
        const rt = get().refreshToken;
        if (!rt) return null;
        try {
          const r = await customerAuth.refresh(rt);
          set({ accessToken: r.accessToken, refreshToken: r.refreshToken });
          return r.accessToken;
        } catch {
          set({ accessToken: null, refreshToken: null, account: null });
          return null;
        }
      },
      signOut: async () => {
        const { refreshToken, accessToken } = get();
        if (refreshToken && accessToken) customerAuth.logout(refreshToken, accessToken).catch(() => undefined);
        set({ accessToken: null, refreshToken: null, account: null });
      },
    }),
    {
      name: "ym.session",
      storage: createJSONStorage(() => secure),
      partialize: (s) => ({ accessToken: s.accessToken, refreshToken: s.refreshToken, account: s.account }),
    }
  )
);

/* ---------- cart (one store at a time) ---------- */

export interface CartLine {
  key: string;
  item: MenuItem;
  quantity: number;
  options: ModifierOption[];
  notes?: string;
}

interface CartState {
  storeSlug: string | null;
  storeName: string | null;
  currency: string;
  lines: CartLine[];
  add: (store: { slug: string; name: string; currency: string }, item: MenuItem, options?: ModifierOption[], notes?: string) => "added" | "switched";
  setQuantity: (key: string, quantity: number) => void;
  clear: () => void;
  count: () => number;
  subtotal: () => number;
}

const lineKey = (item: MenuItem, options: ModifierOption[], notes?: string) =>
  `${item.id}:${options.map((o) => o.id).sort((a, b) => a - b).join(",")}:${notes ?? ""}`;

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      storeSlug: null,
      storeName: null,
      currency: "INR",
      lines: [],
      add: (store, item, options = [], notes) => {
        const switched = get().storeSlug !== null && get().storeSlug !== store.slug;
        const key = lineKey(item, options, notes);
        const lines = switched ? [] : [...get().lines];
        const existing = lines.find((l) => l.key === key);
        if (existing) existing.quantity += 1;
        else lines.push({ key, item, quantity: 1, options, notes });
        set({ storeSlug: store.slug, storeName: store.name, currency: store.currency, lines });
        return switched ? "switched" : "added";
      },
      setQuantity: (key, quantity) => {
        const lines = get().lines.map((l) => (l.key === key ? { ...l, quantity } : l)).filter((l) => l.quantity > 0);
        set({ lines, ...(lines.length ? {} : { storeSlug: null, storeName: null }) });
      },
      clear: () => set({ lines: [], storeSlug: null, storeName: null }),
      count: () => get().lines.reduce((n, l) => n + l.quantity, 0),
      subtotal: () => get().lines.reduce((n, l) => n + l.quantity * (l.item.price + l.options.reduce((s, o) => s + o.price, 0)), 0),
    }),
    { name: "ym.cart", storage: createJSONStorage(() => AsyncStorage) }
  )
);

/* ---------- recent stores + tracked guest orders ---------- */

export interface RecentStore { slug: string; name: string; tagline?: string; logo?: string; hero?: string; visitedAt: number }
export interface TrackedOrder { slug: string; token: string; storeName: string; orderNumber: string; placedAt: number; last?: PublicOrder }

interface LocalState {
  currentSlug: string | null;
  recent: RecentStore[];
  tracked: TrackedOrder[];
  visit: (s: Omit<RecentStore, "visitedAt">) => void;
  setCurrent: (slug: string | null) => void;
  track: (t: Omit<TrackedOrder, "placedAt">) => void;
  updateTracked: (token: string, last: PublicOrder) => void;
}

export const useLocal = create<LocalState>()(
  persist(
    (set, get) => ({
      currentSlug: null,
      recent: [],
      tracked: [],
      visit: (s) => set({
        currentSlug: s.slug,
        recent: [{ ...s, visitedAt: Date.now() }, ...get().recent.filter((r) => r.slug !== s.slug)].slice(0, 12),
      }),
      setCurrent: (slug) => set({ currentSlug: slug }),
      track: (t) => set({ tracked: [{ ...t, placedAt: Date.now() }, ...get().tracked.filter((x) => x.token !== t.token)].slice(0, 50) }),
      updateTracked: (token, last) => set({ tracked: get().tracked.map((t) => (t.token === token ? { ...t, last } : t)) }),
    }),
    { name: "ym.local", storage: createJSONStorage(() => AsyncStorage) }
  )
);
