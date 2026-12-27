import { GlassSurface, Icon, StatusChip, TintedBackdrop, type ChipTone, type IconProps } from "@floyet/ui/native";
import { useRouter } from "expo-router";
import React from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextStyle, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTheme } from "../theme";

/* ---- Screen scaffold: tinted ground + optional top bar ---- */

export function Screen({
  children,
  title,
  subtitle,
  back,
  right,
  scroll = true,
  padBottom = true,
  contentStyle,
}: {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  back?: boolean;
  right?: React.ReactNode;
  scroll?: boolean;
  padBottom?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const body = (
    <>
      {title ? (
        <View style={[s.topBar, { paddingTop: insets.top + 8, paddingHorizontal: t.layout.phoneMargin }]}>
          {back ? (
            <IconButton name="back" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} />
          ) : null}
          <View style={{ flex: 1, minWidth: 0 }}>
            {subtitle ? <Text style={[s.subtitle, { color: t.colors.subtext }]} numberOfLines={1}>{subtitle}</Text> : null}
            <Text style={[s.title, { color: t.colors.ink }]} numberOfLines={1}>{title}</Text>
          </View>
          {right}
        </View>
      ) : null}
      {children}
    </>
  );
  return (
    <View style={{ flex: 1, backgroundColor: t.colors.background }}>
      <TintedBackdrop theme={t} />
      {scroll ? (
        <ScrollView
          contentContainerStyle={[
            { paddingBottom: padBottom ? t.layout.tabBarInset + 24 : insets.bottom + 24 },
            !title && { paddingTop: insets.top + 8 },
            contentStyle,
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {body}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, !title && { paddingTop: insets.top + 8 }, contentStyle]}>{body}</View>
      )}
    </View>
  );
}

export function Section({ title, action, onAction, children }: { title: string; action?: string; onAction?: () => void; children: React.ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ gap: 10 }}>
      <View style={[s.row, { justifyContent: "space-between", paddingHorizontal: 4 }]}>
        <Text style={[s.sectionTitle, { color: t.colors.ink }]}>{title}</Text>
        {action ? (
          <Pressable onPress={onAction} hitSlop={t.hitSlop.md}>
            <Text style={{ color: t.colors.accentText, fontWeight: "600", fontSize: 14 }}>{action}</Text>
          </Pressable>
        ) : null}
      </View>
      {children}
    </View>
  );
}

/* ---- Cards & rows ---- */

export function Card({ children, style, onPress, strong }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; strong?: boolean }) {
  const t = useTheme();
  const surface = (
    <GlassSurface theme={t} strong={strong} style={[{ borderRadius: t.radius.xl, padding: t.spacing.lg }, style]}>
      {children}
    </GlassSurface>
  );
  if (!onPress) return surface;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [pressed && { opacity: t.press.opacity, transform: [{ scale: t.press.scale }] }]}>
      {surface}
    </Pressable>
  );
}

export function Row({ children, style, onPress }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  const t = useTheme();
  return (
    <Card onPress={onPress} style={[{ borderRadius: t.radius.lg, padding: 14, flexDirection: "row", alignItems: "center", gap: 14 }, style]}>
      {children}
    </Card>
  );
}

/* ---- Controls ---- */

export function PrimaryButton({
  label, onPress, tone = "ink", loading, disabled, icon, style,
}: { label: string; onPress?: () => void; tone?: "ink" | "accent" | "glass"; loading?: boolean; disabled?: boolean; icon?: IconProps["name"]; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  const bg = tone === "accent" ? t.colors.accent : tone === "ink" ? t.colors.panel : "transparent";
  const fg = tone === "accent" ? t.colors.onAccent : tone === "ink" ? t.colors.onPanel : t.colors.ink;
  const inner = (
    <View style={[s.row, { justifyContent: "center", gap: 8, height: t.controls.buttonHeight, paddingHorizontal: 22 }]}>
      {loading ? <ActivityIndicator color={fg} /> : icon ? <Icon name={icon} size={18} color={fg} /> : null}
      <Text style={{ color: fg, fontSize: 16, fontWeight: "600" }}>{label}</Text>
    </View>
  );
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [{ opacity: disabled ? 0.5 : pressed ? t.press.opacity : 1 }, style]}
    >
      {tone === "glass" ? (
        <GlassSurface theme={t} style={{ borderRadius: t.radius.pill }}>{inner}</GlassSurface>
      ) : (
        <View style={{ borderRadius: t.radius.pill, backgroundColor: bg }}>{inner}</View>
      )}
    </Pressable>
  );
}

export function IconButton({ name, label, onPress, badge }: { name: IconProps["name"]; label: string; onPress?: () => void; badge?: number }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={t.hitSlop.sm} style={({ pressed }) => [pressed && { opacity: t.press.opacity }]}>
      <GlassSurface theme={t} style={{ width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" }}>
        <Icon name={name} size={20} color={t.colors.ink} />
        {badge ? (
          <View style={[s.badge, { backgroundColor: t.colors.accent, borderColor: t.colors.surface }]}>
            <Text style={{ color: t.colors.onAccent, fontSize: 10, fontWeight: "700" }}>{badge > 9 ? "9+" : badge}</Text>
          </View>
        ) : null}
      </GlassSurface>
    </Pressable>
  );
}

export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress?: () => void }) {
  const t = useTheme();
  const inner = (
    <Text style={{ color: active ? t.colors.onPanel : t.colors.ink, fontSize: 14, fontWeight: active ? "600" : "500" }}>{label}</Text>
  );
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: !!active }} onPress={onPress} style={({ pressed }) => [pressed && { opacity: t.press.opacity }]}>
      {active ? (
        <View style={[s.chip, { backgroundColor: t.colors.panel, borderRadius: t.radius.pill }]}>{inner}</View>
      ) : (
        <GlassSurface theme={t} style={[s.chip, { borderRadius: t.radius.pill }]}>{inner}</GlassSurface>
      )}
    </Pressable>
  );
}

export function Stepper({ value, onChange, min = 0 }: { value: number; onChange: (v: number) => void; min?: number }) {
  const t = useTheme();
  return (
    <GlassSurface theme={t} style={[s.row, { borderRadius: t.radius.pill, height: 36, paddingHorizontal: 6, gap: 12 }]}>
      <Pressable accessibilityLabel="Remove one" onPress={() => onChange(Math.max(min, value - 1))} hitSlop={t.hitSlop.sm} style={s.stepBtn}>
        <Icon name="minus" size={16} color={t.colors.ink} />
      </Pressable>
      <Text style={{ fontSize: 14, fontWeight: "600", color: t.colors.ink, minWidth: 14, textAlign: "center" }}>{value}</Text>
      <Pressable accessibilityLabel="Add one" onPress={() => onChange(value + 1)} hitSlop={t.hitSlop.sm} style={[s.stepBtn, { backgroundColor: t.colors.panel }]}>
        <Icon name="plus" size={16} color={t.colors.onPanel} />
      </Pressable>
    </GlassSurface>
  );
}

export function Field({ label, style, ...props }: React.ComponentProps<typeof TextInput> & { label: string; style?: StyleProp<TextStyle> }) {
  const t = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontSize: 13, fontWeight: "600", color: t.colors.subtext }}>{label}</Text>
      <GlassSurface theme={t} strong style={{ borderRadius: t.radius.md }}>
        <TextInput
          placeholderTextColor={t.colors.tertiary}
          {...props}
          style={[{ height: t.controls.inputHeight, paddingHorizontal: 14, fontSize: 16, color: t.colors.ink }, style]}
        />
      </GlassSurface>
    </View>
  );
}

export function Status({ status }: { status: string }) {
  const t = useTheme();
  const tone: ChipTone =
    status === "preparing" ? "accent" : status === "ready" || status === "completed" || status === "paid" ? "success"
    : status === "pending" || status === "unpaid" ? "warning" : status === "cancelled" ? "danger" : status === "accepted" ? "info" : "neutral";
  const label: Record<string, string> = { pending: "Placed", accepted: "Accepted", preparing: "Cooking", ready: "Ready", completed: "Completed", cancelled: "Cancelled", paid: "Paid", unpaid: "Pay at counter", partial: "Part paid" };
  return <StatusChip theme={t} tone={tone} label={label[status] ?? status} />;
}

export function Empty({ icon = "info", title, body, action, onAction }: { icon?: IconProps["name"]; title: string; body?: string; action?: string; onAction?: () => void }) {
  const t = useTheme();
  return (
    <Card style={{ alignItems: "center", gap: 10, paddingVertical: 32 }}>
      <View style={{ width: 56, height: 56, borderRadius: 18, backgroundColor: t.colors.accentSoft, alignItems: "center", justifyContent: "center" }}>
        <Icon name={icon} size={26} color={t.colors.accentText} />
      </View>
      <Text style={{ fontSize: 17, fontWeight: "600", color: t.colors.ink, textAlign: "center" }}>{title}</Text>
      {body ? <Text style={{ fontSize: 14, color: t.colors.subtext, textAlign: "center", lineHeight: 20 }}>{body}</Text> : null}
      {action ? <PrimaryButton label={action} onPress={onAction} style={{ marginTop: 6 }} /> : null}
    </Card>
  );
}

export function VegMark({ veg }: { veg?: boolean | null }) {
  if (veg == null) return null;
  const color = veg ? "#1B7A4A" : "#B23A2E";
  return (
    <View style={{ width: 12, height: 12, borderWidth: 1.5, borderColor: color, borderRadius: 3, alignItems: "center", justifyContent: "center" }}>
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: color }} />
    </View>
  );
}

export const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center" },
  topBar: { flexDirection: "row", alignItems: "center", gap: 12, paddingBottom: 12 },
  title: { fontSize: 22, fontWeight: "700", letterSpacing: -0.4 },
  subtitle: { fontSize: 13 },
  sectionTitle: { fontSize: 17, fontWeight: "600" },
  chip: { height: 40, paddingHorizontal: 16, alignItems: "center", justifyContent: "center" },
  stepBtn: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  badge: { position: "absolute", top: -4, right: -4, minWidth: 18, height: 18, paddingHorizontal: 4, borderRadius: 9, borderWidth: 2, alignItems: "center", justifyContent: "center" },
});
