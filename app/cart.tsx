import { useRouter } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";

import { Card, Chip, Empty, Field, PrimaryButton, Screen, Stepper, VegMark, s } from "../src/components/ui";
import { ApiError, newCheckoutKey, storefront } from "../src/lib/api";
import { money, timeLabel } from "../src/lib/format";
import type { OrderType } from "../src/lib/types";
import { useStorefront } from "../src/lib/useStorefront";
import { useCart, useLocal, useSession } from "../src/store";
import { useTheme } from "../src/theme";

export default function CartScreen() {
  const t = useTheme();
  const router = useRouter();
  const cart = useCart();
  const { data } = useStorefront(cart.storeSlug);
  const account = useSession((x) => x.account);
  const accessToken = useSession((x) => x.accessToken);
  const refresh = useSession((x) => x.refresh);
  const track = useLocal((l) => l.track);

  const [orderType, setOrderType] = useState<OrderType>("takeaway");
  const [slots, setSlots] = useState<string[]>([]);
  const [slot, setSlot] = useState<string | null>(null);
  const [name, setName] = useState(account?.name ?? "");
  const [phone, setPhone] = useState(account?.phone ?? "");
  const [address, setAddress] = useState(account?.savedAddresses?.[0]?.address ?? "");
  const [postcode, setPostcode] = useState(account?.savedAddresses?.[0]?.postcode ?? "");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [key, setKey] = useState<string | null>(null);

  const settings = data?.settings;
  const currency = cart.currency;
  const subtotal = cart.subtotal();
  const taxRate = data ? (data.store.cgst + data.store.sgst) / 100 : 0;
  const deliveryFee = orderType === "delivery" ? settings?.deliveryFee ?? 0 : 0;
  const total = subtotal + subtotal * taxRate + deliveryFee;
  const needsVerify = settings?.phoneVerification && settings.phoneVerification !== "off" && !accessToken;

  useEffect(() => { void newCheckoutKey().then(setKey); }, []);
  useEffect(() => {
    if (!settings) return;
    if (!settings.pickup && settings.delivery) queueMicrotask(() => setOrderType("delivery"));
  }, [settings]);
  useEffect(() => {
    if (!cart.storeSlug) return;
    storefront.slots(cart.storeSlug).then((r) => { setSlots(r.slots); setSlot((cur) => cur ?? r.slots[0] ?? null); }).catch(() => setSlots([]));
  }, [cart.storeSlug]);
  useEffect(() => { if (account) queueMicrotask(() => { setName((n) => n || account.name); setPhone((p) => p || account.phone); }); }, [account]);

  const slotGroups = useMemo(() => {
    const g = new Map<string, string[]>();
    slots.forEach((iso) => { const day = new Date(iso).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }); g.set(day, [...(g.get(day) ?? []), iso]); });
    return Array.from(g.entries());
  }, [slots]);

  const place = async () => {
    if (!cart.storeSlug || !data || !key) return;
    if (!name.trim() || !phone.trim()) { Alert.alert("Almost there", "Add your name and phone number so the restaurant can reach you."); return; }
    if (!slot) { Alert.alert("Pick a time", "Choose when you'd like your order."); return; }
    if (orderType === "delivery" && (!address.trim() || !postcode.trim())) { Alert.alert("Delivery address", "Add your address and postcode."); return; }
    if (settings && subtotal < settings.minimumOrder) { Alert.alert("Minimum order", `This restaurant needs orders of at least ${money(settings.minimumOrder, currency)}.`); return; }
    if (needsVerify) { router.push({ pathname: "/auth", params: { phone } }); return; }
    setBusy(true);
    try {
      const input = {
        orderType,
        items: cart.lines.map((l) => ({ menuItem: l.item.id, quantity: l.quantity, modifiers: l.options.map((o) => o.id), notes: l.notes })),
        customerName: name.trim(), customerPhone: phone.trim(),
        address: orderType === "delivery" ? address.trim() : undefined,
        postcode: orderType === "delivery" ? postcode.trim() : undefined,
        note: note.trim() || undefined, scheduledFor: slot,
      };
      let token = accessToken;
      let res;
      try { res = await storefront.checkout(cart.storeSlug, input, key, token); }
      catch (e) {
        if (e instanceof ApiError && e.status === 401 && token) { token = await refresh(); if (token) res = await storefront.checkout(cart.storeSlug, input, key, token); else throw e; }
        else throw e;
      }
      if (!res) throw new Error("Couldn't place the order.");
      track({ slug: cart.storeSlug, token: res.token, storeName: data.store.name, orderNumber: res.order.orderNumber, last: res.order });
      cart.clear();
      router.replace(`/order/${cart.storeSlug}/${res.token}`);
    } catch (e: any) {
      if (e instanceof ApiError && e.status === 401) { router.push({ pathname: "/auth", params: { phone } }); return; }
      Alert.alert("Couldn't place the order", e?.message ?? "Please try again.");
      void newCheckoutKey().then(setKey);
    } finally { setBusy(false); }
  };

  if (!cart.lines.length) {
    return (
      <Screen title="Your order" back padBottom={false} contentStyle={{ paddingHorizontal: t.layout.phoneMargin }}>
        <Empty icon="pos" title="Nothing in your order yet" body="Add dishes from a restaurant's menu." action="Browse menu" onAction={() => router.replace("/menu")} />
      </Screen>
    );
  }

  return (
    <Screen title="Your order" subtitle={cart.storeName ?? undefined} back padBottom={false} contentStyle={{ paddingHorizontal: t.layout.phoneMargin, gap: 16 }}>
      <View style={{ gap: 10 }}>
        {cart.lines.map((l) => (
          <Card key={l.key} style={{ padding: 14, flexDirection: "row", alignItems: "center", gap: 12 }}>
            <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
              <View style={[s.row, { gap: 6 }]}><VegMark veg={l.item.isVeg} /><Text style={{ fontSize: 15, fontWeight: "600", color: t.colors.ink }} numberOfLines={1}>{l.item.name}</Text></View>
              {l.options.length ? <Text style={{ fontSize: 12, color: t.colors.subtext }} numberOfLines={1}>{l.options.map((o) => o.name).join(", ")}</Text> : null}
              {l.notes ? <Text style={{ fontSize: 12, color: t.colors.subtext, fontStyle: "italic" }} numberOfLines={1}>“{l.notes}”</Text> : null}
              <Text style={{ fontSize: 14, fontWeight: "600", color: t.colors.ink }}>{money((l.item.price + l.options.reduce((n, o) => n + o.price, 0)) * l.quantity, currency)}</Text>
            </View>
            <Stepper value={l.quantity} onChange={(v) => cart.setQuantity(l.key, v)} />
          </Card>
        ))}
      </View>

      {settings ? (
        <Card style={{ gap: 12 }}>
          <Text style={{ fontSize: 16, fontWeight: "600", color: t.colors.ink }}>How would you like it?</Text>
          <View style={[s.row, { gap: 8 }]}>
            {settings.pickup ? <Chip label="Pickup" active={orderType === "takeaway"} onPress={() => setOrderType("takeaway")} /> : null}
            {settings.delivery ? <Chip label={`Delivery${settings.deliveryFee ? ` · ${money(settings.deliveryFee, currency)}` : ""}`} active={orderType === "delivery"} onPress={() => setOrderType("delivery")} /> : null}
          </View>
          {orderType === "delivery" ? (
            <>
              <Field label="Delivery address" value={address} onChangeText={setAddress} placeholder="House, street, landmark" />
              <Field label="Postcode" value={postcode} onChangeText={setPostcode} placeholder={settings.deliveryPostcodes[0] ?? "Postcode"} autoCapitalize="characters" />
            </>
          ) : null}
        </Card>
      ) : null}

      <Card style={{ gap: 12 }}>
        <Text style={{ fontSize: 16, fontWeight: "600", color: t.colors.ink }}>When</Text>
        {slotGroups.length === 0 ? (
          <Text style={{ color: t.colors.subtext }}>{settings?.paused ? "Online ordering is paused right now." : "No slots available today."}</Text>
        ) : slotGroups.map(([day, list]) => (
          <View key={day} style={{ gap: 8 }}>
            <Text style={{ fontSize: 13, fontWeight: "600", color: t.colors.subtext }}>{day}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {list.map((iso) => <Chip key={iso} label={timeLabel(iso).replace(/^\w+,?\s*/, "")} active={slot === iso} onPress={() => setSlot(iso)} />)}
            </ScrollView>
          </View>
        ))}
      </Card>

      <Card style={{ gap: 12 }}>
        <Text style={{ fontSize: 16, fontWeight: "600", color: t.colors.ink }}>Your details</Text>
        <Field label="Name" value={name} onChangeText={setName} placeholder="Your name" autoCapitalize="words" />
        <Field label="Phone" value={phone} onChangeText={setPhone} placeholder="10-digit mobile" keyboardType="phone-pad" editable={!account} />
        {account ? <Text style={{ fontSize: 12, color: t.colors.success, fontWeight: "600" }}>Verified</Text> : needsVerify ? <Text style={{ fontSize: 12, color: t.colors.subtext }}>You&apos;ll confirm this number with a one-time code.</Text> : null}
        <Field label="Note for the restaurant" value={note} onChangeText={setNote} placeholder="Optional" />
      </Card>

      <Card style={{ gap: 8 }}>
        <Line label="Subtotal" value={money(subtotal, currency)} />
        {taxRate ? <Line label={`GST ${(taxRate * 100).toFixed(taxRate * 100 % 1 ? 1 : 0)}%`} value={money(subtotal * taxRate, currency)} /> : null}
        {deliveryFee ? <Line label="Delivery" value={money(deliveryFee, currency)} /> : null}
        <View style={{ height: 1, backgroundColor: t.colors.border, marginVertical: 4 }} />
        <Line label="Total" value={money(total, currency)} bold />
        <Text style={{ fontSize: 12, color: t.colors.subtext }}>Pay at the restaurant when you collect, or on delivery.</Text>
      </Card>

      <PrimaryButton tone="accent" label={needsVerify ? "Verify phone & place order" : "Place order"} loading={busy} disabled={!slot && slots.length > 0} onPress={place} icon={needsVerify ? "phone" : "check"} />
      <Pressable onPress={() => Alert.alert("Clear order?", undefined, [{ text: "Keep" }, { text: "Clear", style: "destructive", onPress: () => { cart.clear(); router.back(); } }])} style={{ alignSelf: "center", padding: 8 }}>
        <Text style={{ color: t.colors.danger, fontWeight: "600" }}>Clear order</Text>
      </Pressable>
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
