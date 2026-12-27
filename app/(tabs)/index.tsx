import { Icon } from "@floyet/ui/native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";

import { Card, Empty, IconButton, Row, Screen, Section, s } from "../../src/components/ui";
import { directory } from "../../src/lib/api";
import type { DirectoryStore } from "../../src/lib/types";
import { useCart, useLocal, useSession } from "../../src/store";
import { useTheme } from "../../src/theme";

export default function Home() {
  const t = useTheme();
  const router = useRouter();
  const recent = useLocal((l) => l.recent);
  const currentSlug = useLocal((l) => l.currentSlug);
  const account = useSession((x) => x.account);
  const cartCount = useCart((c) => c.lines.reduce((n, l) => n + l.quantity, 0));
  const [q, setQ] = useState("");
  const [stores, setStores] = useState<DirectoryStore[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = async (query = q) => {
    try { setError(null); const r = await directory.stores(query.trim()); setStores(r.stores); }
    catch (e: any) { setError(e?.message ?? "Couldn't load restaurants."); }
  };
  useEffect(() => { const id = setTimeout(() => { void load(); }, q ? 300 : 0); return () => clearTimeout(id); }, [q]); // eslint-disable-line react-hooks/exhaustive-deps

  const current = recent.find((r) => r.slug === currentSlug);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <Screen
      title={account?.name ? account.name.split(" ")[0] : "YoungMenu"}
      subtitle={greeting}
      right={<IconButton name="pos" label="Your order" badge={cartCount} onPress={() => router.push("/cart")} />}
      contentStyle={{ paddingHorizontal: t.layout.phoneMargin, gap: 18 }}
    >
      <Card style={{ padding: 6 }}>
        <View style={[s.row, { gap: 10, paddingLeft: 12 }]}>
          <Icon name="search" size={18} color={t.colors.subtext} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Search restaurants, cafés, bakers"
            placeholderTextColor={t.colors.tertiary}
            style={{ flex: 1, height: 44, fontSize: 16, color: t.colors.ink }}
            returnKeyType="search"
          />
          {q ? (
            <Pressable accessibilityLabel="Clear search" onPress={() => setQ("")} hitSlop={t.hitSlop.md} style={{ paddingRight: 12 }}>
              <Icon name="close" size={18} color={t.colors.subtext} />
            </Pressable>
          ) : null}
        </View>
      </Card>

      {current && !q ? (
        <Card onPress={() => router.push(`/store/${current.slug}`)} style={{ padding: 0, overflow: "hidden" }}>
          {current.hero ? <Image source={{ uri: current.hero }} style={{ width: "100%", height: 150 }} contentFit="cover" /> : null}
          <View style={{ padding: t.spacing.lg, gap: 4 }}>
            <Text style={{ fontSize: 12, fontWeight: "600", color: t.colors.accentText }}>You&apos;re ordering from</Text>
            <Text style={{ fontSize: 20, fontWeight: "700", color: t.colors.ink }}>{current.name}</Text>
            {current.tagline ? <Text style={{ fontSize: 14, color: t.colors.subtext }}>{current.tagline}</Text> : null}
            <View style={[s.row, { gap: 10, marginTop: 10 }]}>
              <Pill label="See menu" onPress={() => { useLocal.getState().setCurrent(current.slug); router.navigate("/menu"); }} primary />
              <Pill label="Store info" onPress={() => router.push(`/store/${current.slug}`)} />
            </View>
          </View>
        </Card>
      ) : null}

      {recent.length > 1 && !q ? (
        <Section title="Recent">
          <View style={{ gap: 10 }}>
            {recent.filter((r) => r.slug !== currentSlug).slice(0, 3).map((r) => (
              <StoreRow key={r.slug} store={r} onPress={() => router.push(`/store/${r.slug}`)} />
            ))}
          </View>
        </Section>
      ) : null}

      <Section title={q ? "Results" : "Restaurants on YoungMenu"} action={stores ? "Refresh" : undefined} onAction={() => { setRefreshing(true); void load().finally(() => setRefreshing(false)); }}>
        {error ? (
          <Empty icon="wifiOff" title="Couldn't load restaurants" body={error} action="Try again" onAction={() => void load()} />
        ) : stores === null || refreshing ? (
          <Card><Text style={{ color: t.colors.subtext }}>Loading…</Text></Card>
        ) : stores.length === 0 ? (
          <Empty icon="store" title={q ? `Nothing for “${q}”` : "No restaurants yet"} body={q ? "Try a different name or place." : "Scan a YoungMenu QR code at a restaurant to open its menu."} />
        ) : (
          <View style={{ gap: 10 }}>
            {stores.map((st) => (
              <StoreRow key={st.slug} store={st} onPress={() => router.push(`/store/${st.slug}`)} />
            ))}
          </View>
        )}
      </Section>
    </Screen>
  );
}

function Pill({ label, onPress, primary }: { label: string; onPress: () => void; primary?: boolean }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [{ height: 40, paddingHorizontal: 18, borderRadius: 999, alignItems: "center", justifyContent: "center", backgroundColor: primary ? t.colors.panel : t.colors.surfaceMuted, opacity: pressed ? t.press.opacity : 1 }]}>
      <Text style={{ color: primary ? t.colors.onPanel : t.colors.ink, fontWeight: "600", fontSize: 14 }}>{label}</Text>
    </Pressable>
  );
}

export function StoreRow({ store, onPress }: { store: { slug: string; name: string; tagline?: string; address?: string; logo?: string; businessType?: string }; onPress: () => void }) {
  const t = useTheme();
  return (
    <Row onPress={onPress}>
      {store.logo ? (
        <Image source={{ uri: store.logo }} style={{ width: 52, height: 52, borderRadius: 16 }} contentFit="cover" />
      ) : (
        <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: t.colors.accentSoft, alignItems: "center", justifyContent: "center" }}>
          <Text style={{ fontSize: 18, fontWeight: "700", color: t.colors.accentText }}>{store.name.slice(0, 1)}</Text>
        </View>
      )}
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text style={{ fontSize: 16, fontWeight: "600", color: t.colors.ink }} numberOfLines={1}>{store.name}</Text>
        <Text style={{ fontSize: 13, color: t.colors.subtext }} numberOfLines={1}>{store.tagline || store.address || store.businessType || "Restaurant"}</Text>
      </View>
      <Icon name="forward" size={18} color={t.colors.tertiary} />
    </Row>
  );
}
