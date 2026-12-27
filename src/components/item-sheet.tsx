import { GlassSurface, Icon } from "@floyet/ui/native";
import { Image } from "expo-image";
import React, { useMemo, useState } from "react";
import { Alert, Modal, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { money } from "../lib/format";
import type { MenuItem, ModifierOption, StorefrontStore } from "../lib/types";
import { useCart } from "../store";
import { useTheme } from "../theme";
import { PrimaryButton, VegMark, s } from "./ui";

/** Dish detail + modifier picker, as a bottom sheet. */
export function ItemSheet({ item, store, onClose }: { item: MenuItem; store: StorefrontStore; onClose: () => void }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const add = useCart((c) => c.add);
  const [chosen, setChosen] = useState<Record<number, ModifierOption[]>>({});
  const [notes, setNotes] = useState("");

  const options = useMemo(() => Object.values(chosen).flat(), [chosen]);
  const extra = options.reduce((n, o) => n + o.price, 0);
  const valid = item.groups.every((g) => (chosen[g.id]?.length ?? 0) >= g.min);

  const toggle = (groupId: number, max: number, opt: ModifierOption) => {
    setChosen((prev) => {
      const cur = prev[groupId] ?? [];
      const has = cur.some((o) => o.id === opt.id);
      let next: ModifierOption[];
      if (has) next = cur.filter((o) => o.id !== opt.id);
      else if (max <= 1) next = [opt];
      else if (cur.length >= max) return prev;
      else next = [...cur, opt];
      return { ...prev, [groupId]: next };
    });
  };

  const confirm = () => {
    const result = add({ slug: store.slug, name: store.name, currency: store.currency }, item, options, notes.trim() || undefined);
    if (result === "switched") Alert.alert("Started a new order", `Your order is now from ${store.name}.`);
    onClose();
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: t.colors.overlay }} onPress={onClose} accessibilityLabel="Close" />
      <GlassSurface theme={t} strong style={{ borderTopLeftRadius: 32, borderTopRightRadius: 32, maxHeight: "88%", paddingBottom: Math.max(insets.bottom, 12) }}>
        <View style={{ alignSelf: "center", width: 40, height: 5, borderRadius: 3, backgroundColor: t.colors.border, marginTop: 10 }} />
        <ScrollView contentContainerStyle={{ padding: t.layout.phoneMargin, gap: 16 }} keyboardShouldPersistTaps="handled">
          {item.image ? <Image source={{ uri: item.image }} style={{ width: "100%", height: 200, borderRadius: 24 }} contentFit="cover" /> : null}
          <View style={{ gap: 6 }}>
            <View style={[s.row, { gap: 8 }]}><VegMark veg={item.isVeg} /><Text style={{ fontSize: 12, fontWeight: "600", color: t.colors.subtext }}>{item.category}</Text></View>
            <Text style={{ fontSize: 22, fontWeight: "700", color: t.colors.ink, letterSpacing: -0.4 }}>{item.name}</Text>
            {item.description ? <Text style={{ fontSize: 15, color: t.colors.subtext, lineHeight: 21 }}>{item.description}</Text> : null}
            {item.includes.length ? <Text style={{ fontSize: 13, color: t.colors.subtext }}>Includes {item.includes.map((i) => `${i.quantity}× ${i.name}`).join(", ")}</Text> : null}
            {item.allergens.length ? <Text style={{ fontSize: 13, color: t.colors.warning }}>Contains {item.allergens.join(", ")}</Text> : null}
          </View>
          {item.groups.map((g) => (
            <View key={g.id} style={{ gap: 8 }}>
              <View style={[s.row, { justifyContent: "space-between" }]}>
                <Text style={{ fontSize: 16, fontWeight: "600", color: t.colors.ink }}>{g.name}</Text>
                <Text style={{ fontSize: 12, fontWeight: "600", color: g.min > 0 ? t.colors.accentText : t.colors.subtext }}>{g.min > 0 ? "Required" : "Optional"}{g.max > 1 ? ` · up to ${g.max}` : ""}</Text>
              </View>
              {g.options.map((o) => {
                const on = (chosen[g.id] ?? []).some((x) => x.id === o.id);
                return (
                  <Pressable key={o.id} accessibilityRole={g.max <= 1 ? "radio" : "checkbox"} accessibilityState={{ checked: on }} onPress={() => toggle(g.id, g.max, o)}
                    style={[s.row, { justifyContent: "space-between", height: 48, paddingHorizontal: 14, borderRadius: t.radius.md, backgroundColor: on ? t.colors.accentSoft : t.colors.surfaceMuted }]}>
                    <View style={[s.row, { gap: 10 }]}>
                      <View style={{ width: 20, height: 20, borderRadius: g.max <= 1 ? 10 : 6, borderWidth: 2, borderColor: on ? t.colors.accent : t.colors.borderStrong, backgroundColor: on ? t.colors.accent : "transparent", alignItems: "center", justifyContent: "center" }}>
                        {on ? <Icon name="check" size={12} color={t.colors.onAccent} strokeWidth={3} /> : null}
                      </View>
                      <Text style={{ fontSize: 15, color: t.colors.ink }}>{o.name}</Text>
                    </View>
                    {o.price ? <Text style={{ fontSize: 14, fontWeight: "600", color: t.colors.ink }}>+{money(o.price, store.currency)}</Text> : null}
                  </Pressable>
                );
              })}
            </View>
          ))}
          <View style={{ gap: 6 }}>
            <Text style={{ fontSize: 13, fontWeight: "600", color: t.colors.subtext }}>Instructions for the kitchen</Text>
            <TextInput value={notes} onChangeText={setNotes} placeholder="Less spicy, no onion…" placeholderTextColor={t.colors.tertiary} maxLength={500}
              style={{ height: 48, paddingHorizontal: 14, borderRadius: t.radius.md, backgroundColor: t.colors.surfaceMuted, fontSize: 15, color: t.colors.ink }} />
          </View>
        </ScrollView>
        <View style={{ paddingHorizontal: t.layout.phoneMargin, paddingTop: 8 }}>
          <PrimaryButton tone="accent" disabled={!valid || !item.available} onPress={confirm} label={item.available ? `Add · ${money(item.price + extra, store.currency)}` : "Sold out"} />
        </View>
      </GlassSurface>
    </Modal>
  );
}
