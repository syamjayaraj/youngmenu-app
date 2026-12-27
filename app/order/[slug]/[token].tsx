import { Icon } from "@floyet/ui/native";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { Linking, Text, View } from "react-native";

import { Card, Empty, PrimaryButton, Screen, Status, s } from "../../../src/components/ui";
import { storefront } from "../../../src/lib/api";
import { money, timeLabel } from "../../../src/lib/format";
import type { TrackResponse } from "../../../src/lib/types";
import { useLocal } from "../../../src/store";
import { useTheme } from "../../../src/theme";

const STEPS = ["pending", "accepted", "preparing", "ready", "completed"];

export default function TrackOrder() {
  const t = useTheme();
  const router = useRouter();
  const { slug, token } = useLocalSearchParams<{ slug: string; token: string }>();
  const [data, setData] = useState<TrackResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const updateTracked = useLocal((l) => l.updateTracked);

  const load = useCallback(async () => {
    if (!slug || !token) return;
    await null;
    try { const r = await storefront.track(slug, token); setData(r); setError(null); updateTracked(token, r.order); }
    catch (e: any) { setError(e?.message ?? "Couldn't load this order."); }
  }, [slug, token, updateTracked]);

  useEffect(() => {
    queueMicrotask(() => { void load(); });
    const id = setInterval(() => { if (!data || !["completed", "cancelled"].includes(data.order.status)) void load(); }, 20_000);
    return () => clearInterval(id);
  }, [load, data]);

  const order = data?.order;
  const stepIndex = order ? STEPS.indexOf(order.status) : -1;

  return (
    <Screen title={order ? `Order #${order.orderNumber}` : "Order"} subtitle={data?.storeName} back padBottom={false} contentStyle={{ paddingHorizontal: t.layout.phoneMargin, gap: 14 }}>
      {error && !order ? <Empty icon="wifiOff" title="Couldn't load this order" body={error} action="Try again" onAction={load} /> : null}
      {order ? (
        <>
          <Card style={{ gap: 14 }}>
            <View style={[s.row, { justifyContent: "space-between" }]}>
              <Status status={order.status} />
              <Status status={order.paymentStatus} />
            </View>
            {order.status === "cancelled" ? (
              <Text style={{ color: t.colors.danger }}>{order.cancelReason ?? "This order was cancelled."}</Text>
            ) : (
              <View style={[s.row, { gap: 6 }]}>
                {STEPS.slice(0, 4).map((step, i) => (
                  <View key={step} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: i <= stepIndex ? t.colors.accent : t.colors.surfaceMuted }} />
                ))}
              </View>
            )}
            <Text style={{ fontSize: 15, color: t.colors.ink }}>
              {order.status === "pending" ? "Waiting for the restaurant to accept." : order.status === "accepted" ? "Accepted. The kitchen will start soon." : order.status === "preparing" ? "Being cooked right now." : order.status === "ready" ? (order.orderType === "delivery" ? "Ready and on its way." : "Ready for pickup.") : order.status === "completed" ? "Done. Enjoy!" : ""}
            </Text>
            {order.scheduledFor ? (
              <View style={[s.row, { gap: 8 }]}><Icon name="time" size={16} color={t.colors.subtext} /><Text style={{ color: t.colors.subtext }}>{order.orderType === "delivery" ? "Delivery" : "Pickup"} · {timeLabel(order.scheduledFor)}</Text></View>
            ) : null}
          </Card>

          <Card style={{ gap: 10 }}>
            {order.items.map((line, i) => (
              <View key={i} style={[s.row, { justifyContent: "space-between", alignItems: "flex-start" }]}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={{ fontSize: 15, color: t.colors.ink }}>{line.quantity} × {line.name}</Text>
                  {line.modifiers.length ? <Text style={{ fontSize: 12, color: t.colors.subtext }}>{line.modifiers.join(", ")}</Text> : null}
                </View>
                <Text style={{ fontSize: 15, fontWeight: "600", color: t.colors.ink }}>{money(line.total, data.currency)}</Text>
              </View>
            ))}
            <View style={{ height: 1, backgroundColor: t.colors.border }} />
            {order.tax ? <Line label="GST" value={money(order.tax, data.currency)} /> : null}
            {order.deliveryFee ? <Line label="Delivery" value={money(order.deliveryFee, data.currency)} /> : null}
            <Line label="Total" value={money(order.total, data.currency)} bold />
          </Card>

          {data.storePhone ? <PrimaryButton tone="glass" icon="phone" label={`Call ${data.storeName}`} onPress={() => Linking.openURL(`tel:${data.storePhone}`)} /> : null}
          <PrimaryButton label="Order again" onPress={() => { useLocal.getState().setCurrent(slug!); router.replace("/menu"); }} />
        </>
      ) : null}
    </Screen>
  );
}

function Line({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  const t = useTheme();
  return (
    <View style={[s.row, { justifyContent: "space-between" }]}>
      <Text style={{ fontSize: bold ? 17 : 14, fontWeight: bold ? "700" : "500", color: bold ? t.colors.ink : t.colors.subtext }}>{label}</Text>
      <Text style={{ fontSize: bold ? 17 : 14, fontWeight: bold ? "700" : "600", color: t.colors.ink }}>{value}</Text>
    </View>
  );
}
