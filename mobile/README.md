# CIREVE — native companion app (`com.aureliadigital.cireve`)

Capacitor 9 (iOS + Android) · Vite · React 19 · TypeScript · Tailwind. A mobile-native 5-tab companion
(Counter · Scan · Vault · Rituals · Maisons) — not a wrapped website: no landing hero, no pricing/subscription
page, no payment links. Zero server, zero PII.

```
npm install
npm test            # Vitest (core crypto/payload + native-service wrappers/fallbacks)
npm run build       # tsc + vite -> dist/
npx cap sync        # copy dist + plugins into ios/ and android/
npm run assets      # regenerate icons/splash from ../public/cireve-logo.jpg (needs `sharp`)
npm run ios         # open Xcode          (needs full Xcode)
npm run android     # open Android Studio
```

`src/core/` is a copy of `../src/lib`, `../src/schemas`, `../src/data` so `mobile/dist` is self-contained.
Re-copy those folders if the web app's signing/payload format changes.
