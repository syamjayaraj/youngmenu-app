import { Icon } from "@floyet/ui/native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";

import { Card, Chip, Empty, IconButton, Screen, Stepper, VegMark, s } from "../../src/components/ui";
import { money } from "../../src/lib/format";
import type { MenuItem } from "../../src/lib/types";
import { useStorefront } from "../../src/lib/useStorefront";
import { useCart, useLocal } from "../../src/store";
import { useTheme } from "../../src/theme";
import { OrderBar } from "../../src/components/order-bar";
import { ItemSheet } from "../../src/components/item-sheet";

export default function MenuTab() {
  const t = useTheme();
  const router = useRouter();
  const slug = useLocal((l) => l.currentSlug);
  const { data, error, loading, reload } = useStorefront(slug);
  const [category, setCategory] = useState<string>("All");
  const [picked, setPicked] = useState<MenuItem | null>(null);
  const lines = useCart((c) => c.lines);
  const cartSlug = useCart((c) => c.storeSlug);
  const add = useCart((c) => c.add);
  const setQuantity = useCart((c) => c.setQuantity);

  const categories = useMemo(() => {
    const names = Array.from(new Set((data?.items ?? []).map((i) => i.category)));
    return ["All", ...names];
  }, [data]);
  const items = useMemo(() => (data?.items ?? []).filter((i) => category === "All" || i.category === category), [data, category]);

  const qtyOf = (item: MenuItem) => (cartSlug === slug ? lines.filter((l) => l.item.id === item.id).reduce((n, l) => n + l.quantity, 0) : 0);
  const simpleKey = (item: MenuItem) => lines.find((l) => l.item.id === item.id && l.options.length === 0 && !l.notes)?.key;

  const onAdd = (item: MenuItem) => {
    if (!data) return;
    if (item.groups.length) { setPicked(item); return; }
    const result = add({ slug: data.store.slug, name: data.store.name, currency: data.store.currency }, item);
    if (result === "switched") Alert.alert("Started a new order", `Your order is now from ${data.store.name}.`);
  };

  if (!slug) {
    return (
      <Screen title="Menu" contentStyle={{ paddingHorizontal: t.layout.phoneMargin }}>
        <Empty icon="qr" title="Pick a restaurant first" body="Scan a YoungMenu QR code or choose a restaurant from Home." action="Find restaurants" onAction={() => router.navigate("/")} />
      </Screen>
    );
  }

  return (
    <Screen
      title={data?.store.name ?? "Menu"}
      subtitle={data ? (data.settings.pickup && data.settings.delivery ? "Pickup · Delivery" : data.settings.delivery ? "Delivery" : "Pickup") : undefined}
      right={<IconButton name="info" label="Store info" onPress={() => router.push(`/store/${slug}`)} />}
      contentStyle={{ gap: 14 }}
    >
      {error ? (
        <View style={{ paddingHorizontal: t.layout.phoneMargin }}>
          <Empty icon="wifiOff" title="Couldn't load the menu" body={error} action="Try again" onAction={reload} />
        </View>
      ) : !data ? (
        <View style={{ paddingHorizontal: t.layout.phoneMargin }}><Card><Text style={{ color: t.colors.subtext }}>{loading ? "Loading menu…" : ""}</Text></Card></View>
      ) : (
        <>
          {data.settings.paused ? (
            <View style={{ paddingHorizontal: t.layout.phoneMargin }}>
              <Card style={{ backgroundColor: t.colors.warningSoft }}><Text style={{ color: t.colors.warning, fontWeight: "600" }}>Online ordering is paused right now. You can still browse the menu.</Text></Card>
            </View>
          ) : null}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: t.layout.phoneMargin, gap: 8 }}>
            {categories.map((c) => <Chip key={c} label={c} active={c === category} onPress={() => setCategory(c)} />)}
          </ScrollView>
          <View style={{ paddingHorizontal: t.layout.phoneMargin, gap: 12 }}>
            {items.map((item) => {
              const qty = qtyOf(item);
              const key = simpleKey(item);
              return (
                <Card key={item.id} style={{ padding: 16, flexDirection: "row", gap: 14, alignItems: "center", opacity: item.available ? 1 : 0.55 }} onPress={() => setPicked(item)}>
                  {item.image ? (
                    <Image source={{ uri: item.image }} style={{ width: 96, height: 96, borderRadius: 20 }} contentFit="cover" />
                  ) : (
                    <View style={{ width: 96, height: 96, borderRadius: 20, backgroundColor: t.colors.accentSoft, alignItems: "center", justifyContent: "center" }}>
                      <Icon name="menu" size={34} color={t.colors.accentText} />
                    </View>
                  )}
                  <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
                    <View style={[s.row, { gap: 6 }]}>
                      <VegMark veg={item.isVeg} />
                      {item.groups.length ? <Text style={{ fontSize: 11, fontWeight: "600", color: t.colors.accentText }}>Customisable</Text> : null}
                    </View>
                    <Text style={{ fontSize: 17, fontWeight: "600", color: t.colors.ink }} numberOfLines={2}>{item.name}</Text>
                    {item.description ? <Text style={{ fontSize: 13, color: t.colors.subtext, lineHeight: 18 }} numberOfLines={2}>{item.description}</Text> : null}
                    <View style={[s.row, { justifyContent: "space-between", marginTop: 2 }]}>
                      <Text style={{ fontSize: 17, fontWeight: "700", color: t.colors.ink }}>{money(item.price, data.store.currency)}</Text>
                      {!item.available ? (
                        <Text style={{ fontSize: 12, fontWeight: "600", color: t.colors.subtext }}>Sold out</Text>
                      ) : qty > 0 && key && !item.groups.length ? (
                        <Stepper value={qty} onChange={(v) => setQuantity(key, v)} />
                      ) : (
                        <Pressable accessibilityRole="button" accessibilityLabel={`Add ${item.name}`} onPress={() => onAdd(item)} style={({ pressed }) => [{ height: 36, paddingHorizontal: 16, borderRadius: 999, backgroundColor: t.colors.panel, alignItems: "center", justifyContent: "center", opacity: pressed ? t.press.opacity : 1 }]}>
                          <Text style={{ color: t.colors.onPanel, fontSize: 13, fontWeight: "600" }}>{qty > 0 ? `Add · ${qty} in order` : "Add"}</Text>
                        </Pressable>
                      )}
                    </View>
                  </View>
                </Card>
              );
            })}
            {items.length === 0 ? <Empty icon="menu" title="Nothing in this category" /> : null}
          </View>
        </>
      )}
      {picked && data ? <ItemSheet item={picked} store={data.store} onClose={() => setPicked(null)} /> : null}
      <OrderBar />
    </Screen>
  );
}
