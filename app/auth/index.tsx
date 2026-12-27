import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { Alert, Platform, Text, View } from "react-native";

import { Card, Chip, Field, PrimaryButton, Screen } from "../../src/components/ui";
import { customerAuth } from "../../src/lib/api";
import { useSession } from "../../src/store";
import { useTheme } from "../../src/theme";

/** Phone sign-in: one-time code by SMS or WhatsApp. No passwords anywhere in the Floyet ecosystem's customer apps. */
export default function PhoneAuth() {
  const t = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ phone?: string }>();
  const setSession = useSession((x) => x.setSession);
  const [phone, setPhone] = useState(params.phone ?? "");
  const [channel, setChannel] = useState<"sms" | "whatsapp">("sms");
  const [challenge, setChallenge] = useState<{ id: string; resendAfter: number; codeLength: number } | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);

  useEffect(() => { if (wait <= 0) return; const id = setTimeout(() => setWait((w) => w - 1), 1000); return () => clearTimeout(id); }, [wait]);

  const send = async () => {
    const p = phone.trim();
    if (p.replace(/\D/g, "").length < 10) { Alert.alert("Phone number", "Enter your 10-digit mobile number."); return; }
    setBusy(true);
    try { const r = await customerAuth.requestOtp(p, channel); setChallenge({ id: r.challengeId, resendAfter: r.resendAfter, codeLength: r.codeLength }); setWait(r.resendAfter); }
    catch (e: any) { Alert.alert("Couldn't send the code", e?.message ?? "Please try again."); }
    finally { setBusy(false); }
  };

  const verify = async () => {
    if (!challenge) return;
    setBusy(true);
    try {
      const r = await customerAuth.verify(challenge.id, phone.trim(), code.trim(), Platform.OS === "ios" ? "iPhone" : Platform.OS === "android" ? "Android phone" : "Web");
      setSession(r);
      if (router.canGoBack()) router.back(); else router.replace("/");
    } catch (e: any) { Alert.alert("That code didn't work", e?.message ?? "Check the code and try again."); }
    finally { setBusy(false); }
  };

  return (
    <Screen title="Sign in" subtitle="Takes a few seconds" back padBottom={false} contentStyle={{ paddingHorizontal: t.layout.phoneMargin, gap: 16 }}>
      <Card style={{ gap: 14 }}>
        {!challenge ? (
          <>
            <Text style={{ fontSize: 15, color: t.colors.subtext, lineHeight: 21 }}>We&apos;ll send a one-time code to confirm your number. Restaurants use it to reach you about your order.</Text>
            <Field label="Mobile number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="10-digit mobile" autoFocus textContentType="telephoneNumber" />
            <Text style={{ fontSize: 13, fontWeight: "600", color: t.colors.subtext }}>Send the code by</Text>
            <ChannelRow channel={channel} onChange={setChannel} />
            <PrimaryButton tone="accent" label="Send code" loading={busy} onPress={send} />
          </>
        ) : (
          <>
            <Text style={{ fontSize: 15, color: t.colors.subtext, lineHeight: 21 }}>Enter the {challenge.codeLength}-digit code we sent to {phone} by {channel === "whatsapp" ? "WhatsApp" : "SMS"}.</Text>
            <Field label="Code" value={code} onChangeText={setCode} keyboardType="number-pad" placeholder={"•".repeat(challenge.codeLength)} autoFocus textContentType="oneTimeCode" maxLength={challenge.codeLength} style={{ letterSpacing: 6, fontSize: 22, textAlign: "center" }} />
            <PrimaryButton tone="accent" label="Verify" loading={busy} disabled={code.trim().length < challenge.codeLength} onPress={verify} />
            <PrimaryButton tone="glass" label={wait > 0 ? `Resend in ${wait}s` : "Resend code"} disabled={wait > 0} onPress={send} />
            <PrimaryButton tone="glass" label="Change number" onPress={() => { setChallenge(null); setCode(""); }} />
          </>
        )}
      </Card>
    </Screen>
  );
}

function ChannelRow({ channel, onChange }: { channel: "sms" | "whatsapp"; onChange: (c: "sms" | "whatsapp") => void }) {
  return (
    <View style={{ flexDirection: "row", gap: 8 }}>
      <Chip label="SMS" active={channel === "sms"} onPress={() => onChange("sms")} />
      <Chip label="WhatsApp" active={channel === "whatsapp"} onPress={() => onChange("whatsapp")} />
    </View>
  );
}
