import * as Crypto from "expo-crypto";

import { CMS_URL, SITE_URL } from "./config";
import type {
  CheckoutInput, CustomerAccount, DirectoryStore, PublicOrder, StorefrontMenu, TrackResponse,
} from "./types";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}

type Json = Record<string, unknown>;

async function request<T>(base: string, path: string, init: RequestInit & { token?: string | null } = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json", ...(init.headers as Record<string, string>) };
  if (init.body && !headers["Content-Type"]) headers["Content-Type"] = "application/json";
  if (init.token) headers.Authorization = `Bearer ${init.token}`;
  const res = await fetch(`${base}${path}`, { ...init, headers });
  const text = await res.text();
  let data: any = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = null; }
  if (!res.ok) {
    const message = data?.error?.message || data?.message || `Request failed (${res.status})`;
    throw new ApiError(res.status, message);
  }
  return data as T;
}

const cms = <T,>(path: string, init?: RequestInit & { token?: string | null }) => request<T>(`${CMS_URL}/api`, path, init);
const site = <T,>(path: string, init?: RequestInit) => request<T>(`${SITE_URL}/api`, path, init);

/** A 256-bit key that doubles as the order's tracking token. Keep it: it is the only way back to the order. */
export async function newCheckoutKey(): Promise<string> {
  const bytes = await Crypto.getRandomBytesAsync(32);
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export const storefront = {
  menu: (slug: string) => cms<StorefrontMenu>(`/storefront/${encodeURIComponent(slug)}`),
  slots: (slug: string) => cms<{ slots: string[] }>(`/storefront/${encodeURIComponent(slug)}/slots`),
  checkout: (slug: string, input: CheckoutInput, key: string, token?: string | null) =>
    cms<{ order: PublicOrder; token: string }>(`/storefront/${encodeURIComponent(slug)}/orders`, {
      method: "POST", body: JSON.stringify(input), headers: { "Idempotency-Key": key }, token,
    }),
  track: (slug: string, token: string) =>
    cms<TrackResponse>(`/storefront/${encodeURIComponent(slug)}/orders/${token}`),
  /** Optional: not in the CMS yet. Resolves to [] on 404 so the Offers tab degrades gracefully. */
  offers: async (slug: string) => {
    try {
      const r = await cms<{ offers: { id: number; title: string; description?: string; code?: string; validUntil?: string }[] }>(
        `/storefront/${encodeURIComponent(slug)}/offers`
      );
      return r.offers ?? [];
    } catch (e) {
      if (e instanceof ApiError && (e.status === 404 || e.status === 403)) return [];
      throw e;
    }
  },
};

export const customerAuth = {
  requestOtp: (phone: string, channel: "sms" | "whatsapp" = "sms") =>
    cms<{ challengeId: string; resendAfter: number; expiresIn: number; codeLength: number }>("/storefront/auth/otp", {
      method: "POST", body: JSON.stringify({ phone, channel }),
    }),
  verify: (challengeId: string, phone: string, code: string, deviceName?: string) =>
    cms<{ accessToken: string; refreshToken: string; account: CustomerAccount }>("/storefront/auth/verify", {
      method: "POST", body: JSON.stringify({ challengeId, phone, code, deviceName }),
    }),
  refresh: (refreshToken: string) =>
    cms<{ accessToken: string; refreshToken: string }>("/storefront/auth/refresh", {
      method: "POST", body: JSON.stringify({ refreshToken }),
    }),
  logout: (refreshToken: string, token: string) =>
    cms<{ loggedOut: boolean }>("/storefront/auth/logout", { method: "POST", body: JSON.stringify({ refreshToken }), token }),
  me: (token: string) => cms<{ account: CustomerAccount }>("/storefront/me", { token }),
  updateMe: (token: string, patch: Partial<Pick<CustomerAccount, "name" | "email" | "savedAddresses" | "marketingOptIn">>) =>
    cms<{ account: CustomerAccount }>("/storefront/me", { method: "PUT", body: JSON.stringify(patch as Json), token }),
  orders: (token: string) => cms<{ orders: PublicOrder[] }>("/storefront/me/orders", { token }),
};

export const directory = {
  stores: (q = "") => site<{ stores: DirectoryStore[] }>(`/stores${q ? `?q=${encodeURIComponent(q)}` : ""}`),
  store: (slug: string) => site<{ store: DirectoryStore & { gallery?: { image: string; alt?: string }[]; description?: string } }>(`/stores/${encodeURIComponent(slug)}`),
};
