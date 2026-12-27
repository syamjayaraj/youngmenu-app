import { useRouter } from "expo-router";
import React from "react";

import { Empty, Screen } from "../src/components/ui";
import { useTheme } from "../src/theme";

export default function NotFound() {
  const t = useTheme();
  const router = useRouter();
  return (
    <Screen title="Not found" back padBottom={false} contentStyle={{ paddingHorizontal: t.layout.phoneMargin }}>
      <Empty icon="info" title="That page doesn't exist" action="Go home" onAction={() => router.replace("/")} />
    </Screen>
  );
}
