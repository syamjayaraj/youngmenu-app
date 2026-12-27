# youngmenu-app (customer app)

Customer app for YoungMenu: find a restaurant, browse its menu, order for pickup/delivery, track the order, offers. Expo SDK **58**, expo-router, React 19, RN 0.88. Rebuilt Dec 2026 on the Floyet design language (`@floyet/ui`, repo `syamjayaraj/floyet-ui`). Ecosystem context: `../CLAUDE.md`.

## Layout

- `app/(tabs)/` — the Floyet 5-slot shell: `index` (Home) · `menu` · `orders` · `offers` · `more`. Tab set comes from `navigationShell.youngmenu.user` in `@floyet/ui`; More uses the shared group order (Operate · People · Business · App · Help).
- `app/store/[slug].tsx` — restaurant page. Same path as `youngmenu.com/store/<slug>`, so website QR codes / universal links open here.
- `app/cart.tsx` (modal) — order + checkout. `app/order/[slug]/[token].tsx` — tracking. `app/auth/` — phone OTP sign-in and profile.
- `src/lib/api.ts` — all network calls: CMS storefront API (`/api/storefront/*`, public) and youngmenu.com directory (`/api/stores`). `src/lib/types.ts` mirrors the CMS response shapes; change the CMS first, then these.
- `src/store/` — zustand: `useSession` (tokens in SecureStore), `useCart` (one store at a time), `useLocal` (recent stores, tracked guest orders).
- `src/components/ui.tsx` — Screen, Card, Row, PrimaryButton, Chip, Stepper, Field, Status, Empty, VegMark on top of `@floyet/ui/native`.
- `src/theme.ts` — `createThemePair("youngmenu")`. Never add colours here; product accent lives in floyet-ui `tokens/products.ts`.

## Commands

```bash
npx expo start            # dev
npm run ts:check          # typecheck
npm run lint              # eslint (expo config; react-compiler rules on)
npx expo export --platform web   # verifies the Metro bundle without a device
```

Env: `EXPO_PUBLIC_CMS_URL`, `EXPO_PUBLIC_SITE_URL` — see `.env.example`.

## Rules

- Checkout key = tracking token: 32 random bytes hex, generated once per checkout attempt, sent as `Idempotency-Key`; store it in `useLocal.tracked`. Never log it.
- Glass only via `GlassSurface`/`Card`; always under `TintedBackdrop` (Screen does this). Icons by semantic name through `Icon`, never `@expo/vector-icons`.
- Keep `react-hooks/set-state-in-effect` clean: kick async loads with `queueMicrotask`, not synchronous setState in effects.
- Don't edit `ios/` / `android/` (generated); configure via `app.json`.
