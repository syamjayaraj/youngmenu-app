import { Icon } from "@floyet/ui/native";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { Text, View } from "react-native";

import { Card, Empty, Screen, Section } from "../../src/components/ui";
import { storefront } from "../../src/lib/api";
import { useLocal, useSession } from "../../src/store";
import { useTheme } from "../../src/theme";

type Offer = { id: number; title: string; description?: string; code?: string; validUntil?: string };

export default function OffersTab() {
  const t = useTheme();
  const router = useRouter();
  const slug = useLocal((l) => l.currentSlug);
  const storeName = useLocal((l) => l.recent.find((r) => r.slug === l.currentSlug)?.name);
  const account = useSession((x) => x.account);
  const [offers, setOffers] = useState<Offer[] | null>(null);

  useEffect(() => {
    let live = true;
    if (slug) storefront.offers(slug).then((o) => live && setOffers(o)).catch(() => live && setOffers([]));
    else queueMicrotask(() => live && setOffers(null));
    return () => { live = false; };
  }, [slug]);

  return (
    <Screen title="Offers" subtitle={storeName} contentStyle={{ paddingHorizontal: t.layout.phoneMargin, gap: 18 }}>
      <Card style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
        <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: t.colors.accentSoft, alignItems: "center", justifyContent: "center" }}>
          <Icon name="loyalty" size={22} color={t.colors.accentText} />
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Text style={{ fontSize: 16, fontWeight: "600", color: t.colors.ink }}>{account ? "Loyalty points" : "Earn points on every order"}</Text>
          <Text style={{ fontSize: 13, color: t.colors.subtext }}>{account ? "Points are added by the restaurant when your order is complete." : "Sign in with your phone to collect points at restaurants that offer them."}</Text>
        </View>
        {!account ? <Icon name="forward" size={18} color={t.colors.tertiary} /> : null}
      </Card>
      {!slug ? (
        <Empty icon="offers" title="Pick a restaurant" body="Offers are per restaurant. Choose one on Home to see what's on." action="Find restaurants" onAction={() => router.navigate("/")} />
      ) : offers === null ? null : offers.length === 0 ? (
        <Empty icon="offers" title="No offers right now" body={`${storeName ?? "This restaurant"} hasn't published any offers. Items on sale already show their discounted price on the menu.`} action="See menu" onAction={() => router.navigate("/menu")} />
      ) : (
        <Section title="Current offers">
          <View style={{ gap: 10 }}>
            {offers.map((o) => (
              <Card key={o.id} style={{ gap: 6 }}>
                <Text style={{ fontSize: 17, fontWeight: "600", color: t.colors.ink }}>{o.title}</Text>
                {o.description ? <Text style={{ fontSize: 14, color: t.colors.subtext, lineHeight: 20 }}>{o.description}</Text> : null}
                {o.code ? <Text style={{ fontSize: 13, fontWeight: "700", color: t.colors.accentText }}>Code {o.code}</Text> : null}
              </Card>
            ))}
          </View>
        </Section>
      )}
    </Screen>
  );
}
