import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Alert, Switch, Text, View } from "react-native";

import { Card, Field, PrimaryButton, Screen, s } from "../../src/components/ui";
import { ApiError, customerAuth } from "../../src/lib/api";
import { useSession } from "../../src/store";
import { useTheme } from "../../src/theme";

export default function Profile() {
  const t = useTheme();
  const router = useRouter();
  const { account, accessToken, refresh, setAccount, signOut } = useSession();
  const [name, setName] = useState(account?.name ?? "");
  const [email, setEmail] = useState(account?.email ?? "");
  const [address, setAddress] = useState(account?.savedAddresses?.[0]?.address ?? "");
  const [postcode, setPostcode] = useState(account?.savedAddresses?.[0]?.postcode ?? "");
  const [marketing, setMarketing] = useState(Boolean(account?.marketingOptIn));
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (!accessToken) return;
    setBusy(true);
    const patch = { name: name.trim(), email: email.trim(), marketingOptIn: marketing, savedAddresses: address.trim() ? [{ label: "Home", address: address.trim(), postcode: postcode.trim() || undefined }] : [] };
    try {
      let token = accessToken;
      try { setAccount((await customerAuth.updateMe(token, patch)).account); }
      catch (e) { if (e instanceof ApiError && e.status === 401) { token = (await refresh()) ?? ""; if (!token) throw e; setAccount((await customerAuth.updateMe(token, patch)).account); } else throw e; }
      router.back();
    } catch (e: any) { Alert.alert("Couldn't save", e?.message ?? "Please try again."); }
    finally { setBusy(false); }
  };

  return (
    <Screen title="Your account" subtitle={account?.phone} back padBottom={false} contentStyle={{ paddingHorizontal: t.layout.phoneMargin, gap: 16 }}>
      <Card style={{ gap: 12 }}>
        <Field label="Name" value={name} onChangeText={setName} autoCapitalize="words" />
        <Field label="Email (for receipts)" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
        <Field label="Delivery address" value={address} onChangeText={setAddress} />
        <Field label="Postcode" value={postcode} onChangeText={setPostcode} autoCapitalize="characters" />
        <View style={[s.row, { justifyContent: "space-between" }]}>
          <Text style={{ fontSize: 15, color: t.colors.ink, flex: 1 }}>Offers and updates from restaurants</Text>
          <Switch value={marketing} onValueChange={setMarketing} trackColor={{ true: t.colors.accent }} />
        </View>
        <PrimaryButton tone="accent" label="Save" loading={busy} onPress={save} />
      </Card>
      <PrimaryButton tone="glass" label="Sign out" onPress={() => Alert.alert("Sign out?", undefined, [{ text: "Cancel" }, { text: "Sign out", style: "destructive", onPress: async () => { await signOut(); router.replace("/"); } }])} />
    </Screen>
  );
}
