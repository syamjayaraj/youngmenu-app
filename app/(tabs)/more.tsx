import { Icon, type SemanticIconName } from "@floyet/ui/native";
import { moreGroups } from "@floyet/ui";
import Constants from "expo-constants";
import { useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import React from "react";
import { Alert, Linking, Pressable, Text, View } from "react-native";

import { Card, Screen, Section, s } from "../../src/components/ui";
import { SITE_URL, SUPPORT_WHATSAPP } from "../../src/lib/config";
import { useLocal, useSession } from "../../src/store";
import { useTheme } from "../../src/theme";

type Item = { icon: SemanticIconName; label: string; hint?: string; onPress: () => void; danger?: boolean };

/** More: the same five groups, in the same order, as every Floyet app (Operate · People · Business · App · Help). */
export default function MoreTab() {
  const t = useTheme();
  const router = useRouter();
  const account = useSession((x) => x.account);
  const signOut = useSession((x) => x.signOut);
  const current = useLocal((l) => l.recent.find((r) => r.slug === l.currentSlug));
  const open = (url: string) => WebBrowser.openBrowserAsync(url);

  const groups: { key: string; label: string; items: Item[] }[] = [
    { key: "operate", label: "Your orders", items: [
      { icon: "orders", label: "Order history", hint: account ? "Every order placed with your number" : "Sign in to see orders on all devices", onPress: () => router.navigate("/orders") },
      ...(current ? [{ icon: "store" as const, label: current.name, hint: "Store info, hours, contact", onPress: () => router.push(`/store/${current.slug}`) }] : []),
    ]},
    { key: "people", label: "Account", items: account ? [
      { icon: "profile", label: account.name || account.phone, hint: account.phone, onPress: () => router.push("/auth/profile") },
      { icon: "logout", label: "Sign out", onPress: () => Alert.alert("Sign out?", undefined, [{ text: "Cancel" }, { text: "Sign out", style: "destructive", onPress: () => void signOut() }]), danger: true },
    ] : [
      { icon: "phone", label: "Sign in with phone", hint: "One-time code by SMS or WhatsApp", onPress: () => router.push("/auth") },
    ]},
    { key: "business", label: "For restaurants", items: [
      { icon: "dashboard", label: "YoungMenu Manager", hint: "Run your own restaurant on YoungMenu", onPress: () => open(`${SITE_URL}/youngmenu-manager`) },
    ]},
    { key: "app", label: "App", items: [
      { icon: "info", label: "About YoungMenu", hint: `Version ${Constants.expoConfig?.version ?? ""}`, onPress: () => open(SITE_URL) },
      { icon: "check", label: "Privacy policy", onPress: () => open(`${SITE_URL}/privacy-policy`) },
      { icon: "check", label: "Terms of service", onPress: () => open(`${SITE_URL}/terms-of-service`) },
    ]},
    { key: "help", label: "Help", items: [
      { icon: "whatsapp", label: "Chat with us on WhatsApp", onPress: () => Linking.openURL(SUPPORT_WHATSAPP) },
      { icon: "help", label: "Help centre", onPress: () => open(`${SITE_URL}/contact`) },
    ]},
  ];
  // Keep the ecosystem order even if a group is empty.
  const ordered = moreGroups.map((g) => groups.find((x) => x.key === g.key)).filter((g): g is NonNullable<typeof g> => Boolean(g && g.items.length));

  return (
    <Screen title="More" contentStyle={{ paddingHorizontal: t.layout.phoneMargin, gap: 18 }}>
      {ordered.map((g) => (
        <Section key={g.key} title={g.label}>
          <Card style={{ padding: 6 }}>
            {g.items.map((it, i) => (
              <Pressable key={it.label} accessibilityRole="button" onPress={it.onPress} style={({ pressed }) => [s.row, { gap: 14, minHeight: 56, paddingHorizontal: 12, borderRadius: t.radius.md, backgroundColor: pressed ? t.colors.surfaceMuted : "transparent" }, i > 0 && { borderTopWidth: 1, borderTopColor: t.colors.borderLight }]}>
                <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: it.danger ? t.colors.dangerSoft : t.colors.accentSoft, alignItems: "center", justifyContent: "center" }}>
                  <Icon name={it.icon} size={18} color={it.danger ? t.colors.danger : t.colors.accentText} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={{ fontSize: 15, fontWeight: "600", color: it.danger ? t.colors.danger : t.colors.ink }} numberOfLines={1}>{it.label}</Text>
                  {it.hint ? <Text style={{ fontSize: 12, color: t.colors.subtext }} numberOfLines={1}>{it.hint}</Text> : null}
                </View>
                <Icon name="forward" size={16} color={t.colors.tertiary} />
              </Pressable>
            ))}
          </Card>
        </Section>
      ))}
      <Text style={{ textAlign: "center", fontSize: 12, color: t.colors.tertiary }}>YoungMenu by Floyet Labs & Technologies</Text>
    </Screen>
  );
}
