import { PillTabBar } from "@floyet/ui/native";
import { navigationShell } from "@floyet/ui";
import { Tabs, useRouter } from "expo-router";
import React from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useCart } from "../../src/store";
import { useTheme } from "../../src/theme";

/** The Floyet 5-slot shell: Home · Menu · Orders · Offers · More (nav contract in @floyet/ui). */
const TABS = [...navigationShell.youngmenu.user, { key: "more", label: "More", icon: "more" as const }];
const ROUTE: Record<string, string> = { home: "/", menu: "/menu", orders: "/orders", offers: "/offers", more: "/more" };
const NAME: Record<string, string> = { index: "home", menu: "menu", orders: "orders", offers: "offers", more: "more" };

export default function TabsLayout() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const count = useCart((c) => c.lines.reduce((n, l) => n + l.quantity, 0));

  return (
    <Tabs
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: t.colors.background } }}
      tabBar={({ state }) => (
        <PillTabBar
          theme={t}
          bottomInset={insets.bottom}
          activeKey={NAME[state.routes[state.index]?.name ?? "index"] ?? "home"}
          items={TABS.map((tab) => ({ ...tab, badge: tab.key === "menu" ? count : 0 }))}
          onPress={(key) => router.navigate(ROUTE[key] as any)}
        />
      )}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="menu" />
      <Tabs.Screen name="orders" />
      <Tabs.Screen name="offers" />
      <Tabs.Screen name="more" />
    </Tabs>
  );
}
