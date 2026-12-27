import { Icon } from "@floyet/ui/native";
import { useRouter } from "expo-router";
import React from "react";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { money } from "../lib/format";
import { useCart } from "../store";
import { useTheme } from "../theme";

/** The dark floating "View order" bar shared by Menu and Store screens. Sits above the pill tab bar. */
export function OrderBar({ aboveTabBar = true }: { aboveTabBar?: boolean }) {
  const t = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const count = useCart((c) => c.lines.reduce((n, l) => n + l.quantity, 0));
  const subtotal = useCart((c) => c.lines.reduce((n, l) => n + l.quantity * (l.item.price + l.options.reduce((x, o) => x + o.price, 0)), 0));
  const currency = useCart((c) => c.currency);
  if (!count) return null;
  const bottom = (aboveTabBar ? t.layout.tabBarHeight + t.layout.tabBarBottomGap + 10 : 16) + Math.max(insets.bottom, 10);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push("/cart")}
      style={({ pressed }) => [{ position: "absolute", left: t.layout.phoneMargin, right: t.layout.phoneMargin, bottom, height: 64, borderRadius: 999, backgroundColor: t.colors.panel, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingLeft: 20, paddingRight: 6, boxShadow: t.shadows.floating.boxShadow, opacity: pressed ? 0.9 : 1 } as any]}
    >
      <View>
        <Text style={{ fontSize: 12, color: t.colors.onPanel, opacity: 0.7 }}>{count} item{count === 1 ? "" : "s"}</Text>
        <Text style={{ fontSize: 16, fontWeight: "700", color: t.colors.onPanel }}>{money(subtotal, currency)}</Text>
      </View>
      <View style={{ height: 52, paddingHorizontal: 22, borderRadius: 999, backgroundColor: t.colors.accent, flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Text style={{ color: t.colors.onAccent, fontSize: 15, fontWeight: "600" }}>View order</Text>
        <Icon name="forward" size={18} color={t.colors.onAccent} />
      </View>
    </Pressable>
  );
}
