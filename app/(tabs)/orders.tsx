import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { Text, View } from "react-native";

import { Empty, Row, Screen, Section, Status } from "../../src/components/ui";
import { ApiError, customerAuth } from "../../src/lib/api";
import { money, timeLabel } from "../../src/lib/format";
import type { PublicOrder } from "../../src/lib/types";
import { useLocal, useSession } from "../../src/store";
import { useTheme } from "../../src/theme";

export default function OrdersTab() {
  const t = useTheme();
  const router = useRouter();
  const tracked = useLocal((l) => l.tracked);
  const accessToken = useSession((x) => x.accessToken);
  const refresh = useSession((x) => x.refresh);
  const [history, setHistory] = useState<PublicOrder[] | null>(null);

  const load = useCallback(async () => {
    await null;
    if (!accessToken) { setHistory(null); return; }
    try { setHistory((await customerAuth.orders(accessToken)).orders); }
    catch (e) {
      if (e instanceof ApiError && e.status === 401) { const tk = await refresh(); if (tk) setHistory((await customerAuth.orders(tk)).orders); }
    }
  }, [accessToken, refresh]);
  useEffect(() => { queueMicrotask(() => { void load(); }); }, [load]);

  const active = tracked.filter((o) => !o.last || !["completed", "cancelled"].includes(o.last.status));
  const past = tracked.filter((o) => o.last && ["completed", "cancelled"].includes(o.last.status));
  const trackedNumbers = new Set(tracked.map((o) => o.orderNumber));
  const olderHistory = (history ?? []).filter((o) => !trackedNumbers.has(o.orderNumber));

  return (
    <Screen title="Orders" contentStyle={{ paddingHorizontal: t.layout.phoneMargin, gap: 18 }}>
      {!tracked.length && !olderHistory.length ? (
        <Empty icon="orders" title="No orders yet" body={accessToken ? "Orders you place will show up here with live status." : "Sign in on the More tab to see orders placed with your number on any device."} action="Browse restaurants" onAction={() => router.navigate("/")} />
      ) : null}
      {active.length ? (
        <Section title="In progress">
          <View style={{ gap: 10 }}>
            {active.map((o) => (
              <Row key={o.token} onPress={() => router.push(`/order/${o.slug}/${o.token}`)}>
                <OrderCell number={o.orderNumber} store={o.storeName} when={o.last?.scheduledFor} total={o.last?.total} status={o.last?.status ?? "pending"} />
              </Row>
            ))}
          </View>
        </Section>
      ) : null}
      {past.length || olderHistory.length ? (
        <Section title="Earlier">
          <View style={{ gap: 10 }}>
            {past.map((o) => (
              <Row key={o.token} onPress={() => router.push(`/order/${o.slug}/${o.token}`)}>
                <OrderCell number={o.orderNumber} store={o.storeName} when={o.last?.scheduledFor} total={o.last?.total} status={o.last?.status ?? "completed"} />
              </Row>
            ))}
            {olderHistory.map((o) => (
              <Row key={o.orderNumber}>
                <OrderCell number={o.orderNumber} store={o.store?.name ?? ""} when={o.scheduledFor} total={o.total} status={o.status} currency={o.store?.currency} />
              </Row>
            ))}
          </View>
        </Section>
      ) : null}
    </Screen>
  );
}

function OrderCell({ number, store, when, total, status, currency = "INR" }: { number: string; store: string; when?: string | null; total?: number; status: string; currency?: string }) {
  const t = useTheme();
  return (
    <>
      <View style={{ width: 46, height: 46, borderRadius: 16, backgroundColor: status === "preparing" ? t.colors.accent : t.colors.panel, alignItems: "center", justifyContent: "center" }}>
        <Text style={{ color: "#fff", fontWeight: "700", fontSize: 12 }}>#{number.slice(-3)}</Text>
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
        <Text style={{ fontSize: 15, fontWeight: "600", color: t.colors.ink }} numberOfLines={1}>{store}</Text>
        <Text style={{ fontSize: 13, color: t.colors.subtext }} numberOfLines={1}>{when ? timeLabel(when) : ""}{total != null ? ` · ${money(total, currency)}` : ""}</Text>
      </View>
      <Status status={status} />
    </>
  );
}
