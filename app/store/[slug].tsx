import { Icon, type SemanticIconName } from "@floyet/ui/native";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { Linking, Pressable, ScrollView, Text, View } from "react-native";

import { OrderBar } from "../../src/components/order-bar";
import { Card, Empty, PrimaryButton, Screen, Section, s } from "../../src/components/ui";
import { directory } from "../../src/lib/api";
import { useStorefront } from "../../src/lib/useStorefront";
import { useLocal } from "../../src/store";
import { useTheme } from "../../src/theme";

type Info = Awaited<ReturnType<typeof directory.store>>["store"];

/** youngmenu.com/store/<slug> opens here (universal link). Same slug, same page. */
export default function StorePage() {
  const t = useTheme();
  const router = useRouter();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { data: menu } = useStorefront(slug ?? null);
  const [info, setInfo] = useState<Info | null>(null);
  const [error, setError] = useState<string | null>(null);
  const visit = useLocal((l) => l.visit);

  useEffect(() => {
    if (!slug) return;
    directory.store(slug).then((r) => { setInfo(r.store); visit({ slug, name: r.store.name, tagline: r.store.tagline, logo: r.store.logo, hero: r.store.hero }); })
      .catch((e) => setError(e?.message ?? "Couldn't load this restaurant."));
  }, [slug, visit]);

  useEffect(() => { if (menu && !info) visit({ slug: menu.store.slug, name: menu.store.name, tagline: menu.store.description ?? undefined }); }, [menu, info, visit]);

  const name = info?.name ?? menu?.store.name;
  const phone = info?.phone ?? menu?.store.phone ?? undefined;
  const address = info?.address ?? menu?.store.address ?? undefined;
  const canOrder = Boolean(menu && menu.settings.enabled && !menu.settings.paused);

  if (error && !menu) {
    return <Screen title="Restaurant" back padBottom={false} contentStyle={{ paddingHorizontal: t.layout.phoneMargin }}><Empty icon="store" title="Restaurant not found" body={error} /></Screen>;
  }

  return (
    <Screen back title={name ?? "Restaurant"} subtitle={info?.businessType ?? menu?.store.businessType} contentStyle={{ gap: 16 }}>
      {info?.hero ? <Image source={{ uri: info.hero }} style={{ marginHorizontal: t.layout.phoneMargin, height: 200, borderRadius: t.radius.xl }} contentFit="cover" /> : null}
      <View style={{ paddingHorizontal: t.layout.phoneMargin, gap: 16 }}>
        <Card style={{ gap: 10 }}>
          <View style={[s.row, { gap: 12 }]}>
            {info?.logo ? <Image source={{ uri: info.logo }} style={{ width: 56, height: 56, borderRadius: 18 }} contentFit="cover" /> : null}
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={{ fontSize: 22, fontWeight: "700", color: t.colors.ink, letterSpacing: -0.4 }}>{name}</Text>
              {info?.tagline ? <Text style={{ fontSize: 14, color: t.colors.subtext }}>{info.tagline}</Text> : null}
            </View>
          </View>
          {info?.description || menu?.store.description ? <Text style={{ fontSize: 15, color: t.colors.inkSoft, lineHeight: 22 }}>{info?.description ?? menu?.store.description}</Text> : null}
          <PrimaryButton tone="accent" icon="menu" label={canOrder ? "See menu & order" : "See menu"} onPress={() => { useLocal.getState().setCurrent(slug!); router.navigate("/menu"); }} />
        </Card>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
          {phone ? <Action icon="phone" label="Call" onPress={() => Linking.openURL(`tel:${phone}`)} /> : null}
          {info?.whatsappNumber ? <Action icon="whatsapp" label="WhatsApp" onPress={() => Linking.openURL(`https://wa.me/${info.whatsappNumber!.replace(/\D/g, "")}`)} /> : null}
          {info?.googleMapsUrl ? <Action icon="store" label="Directions" onPress={() => Linking.openURL(info.googleMapsUrl!)} /> : null}
          {info?.instagramUrl ? <Action icon="share" label="Instagram" onPress={() => Linking.openURL(info.instagramUrl!)} /> : null}
          <Action icon="qr" label="Share" onPress={() => Linking.openURL(`https://youngmenu.com/store/${slug}`)} />
        </ScrollView>

        {(address || info?.openingHours) ? (
          <Section title="Visit">
            <Card style={{ gap: 12 }}>
              {address ? <Fact icon="store" text={address} /> : null}
              {info?.openingHours ? <Fact icon="time" text={info.openingHours} /> : null}
              {menu ? <Fact icon="pos" text={[menu.settings.pickup ? "Pickup" : null, menu.settings.delivery ? "Delivery" : null].filter(Boolean).join(" · ") || "Dine-in"} /> : null}
            </Card>
          </Section>
        ) : null}

        {info?.gallery?.length ? (
          <Section title="Gallery">
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
              {info.gallery.map((g, i) => <Image key={i} source={{ uri: g.image }} style={{ width: 200, height: 140, borderRadius: t.radius.lg }} contentFit="cover" />)}
            </ScrollView>
          </Section>
        ) : null}
      </View>
      <OrderBar aboveTabBar={false} />
    </Screen>
  );
}

function Action({ icon, label, onPress }: { icon: SemanticIconName; label: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [{ alignItems: "center", gap: 6, opacity: pressed ? t.press.opacity : 1 }]}>
      <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: t.colors.panel, alignItems: "center", justifyContent: "center" }}>
        <Icon name={icon} size={22} color={t.colors.onPanel} />
      </View>
      <Text style={{ fontSize: 12, fontWeight: "600", color: t.colors.ink }}>{label}</Text>
    </Pressable>
  );
}

function Fact({ icon, text }: { icon: SemanticIconName; text: string }) {
  const t = useTheme();
  return (
    <View style={[s.row, { gap: 12, alignItems: "flex-start" }]}>
      <Icon name={icon} size={18} color={t.colors.accentText} />
      <Text style={{ flex: 1, fontSize: 15, color: t.colors.ink, lineHeight: 21 }}>{text}</Text>
    </View>
  );
}
