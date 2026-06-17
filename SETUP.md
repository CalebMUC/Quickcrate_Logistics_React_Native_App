# Quickcrate Express — React Native Setup Guide

## Prerequisites

| Tool | Version | Download |
|------|---------|----------|
| Node.js | ≥ 18.x | https://nodejs.org |
| JDK | 17 (LTS) | https://adoptium.net |
| Android Studio | Latest | https://developer.android.com/studio |
| React Native CLI | Latest | `npm install -g react-native-cli` |

> ⚠️ **Free at least 8 GB of disk space before proceeding.**  
> React Native + Android SDK + node_modules needs ~6 GB.

---

## Step 1 — Initialize the Native Project Shell

Run this **once** in an empty folder (not this folder yet):

```bash
npx react-native@0.73.6 init QuickcrateExpress --template react-native-template-typescript
```

Then **copy your `src/`, `App.tsx`, `index.js`, `babel.config.js`,
`metro.config.js`, `tsconfig.json`, `.env.example`, `.gitignore`**
from this workspace into the new folder, replacing the generated files.

> **Or** — if you have enough space — install in this directory directly:
> ```bash
> npx react-native@0.73.6 init QuickcrateExpress --template react-native-template-typescript --directory . --skip-git-init
> ```

---

## Step 2 — Install All Dependencies

```bash
npm install
```

This installs everything in `package.json`, including:
- React Navigation + screens + gesture handler
- Zustand + Immer
- Axios
- react-native-keychain (secure JWT storage)
- jwt-decode
- @microsoft/signalr
- react-native-reanimated

---

## Step 3 — Android SDK Setup

In **Android Studio → SDK Manager**, install:

| Item | Version |
|------|---------|
| Android SDK Platform | API 33 (Android 13) |
| Android SDK Build-Tools | 33.0.0 |
| Android Emulator | Latest |
| Intel HAXM (or AMD-V) | Latest |

Add to `~/.bash_profile` or System Environment Variables:
```
ANDROID_HOME = C:\Users\<you>\AppData\Local\Android\Sdk
PATH += %ANDROID_HOME%\tools;%ANDROID_HOME%\platform-tools
```

---

## Step 4 — react-native-vector-icons Setup (Android)

Edit `android/app/build.gradle` — add at the bottom:
```gradle
apply from: "../../node_modules/react-native-vector-icons/fonts.gradle"
```

---

## Step 5 — Run on Android Emulator

```bash
# Start Metro bundler
npm start

# In another terminal, run on Android
npm run android
```

The app will launch. Since no auth token is stored, it shows the
**Login screen** (Phase 1 placeholder).

---

## Step 6 — Test Role-Based Navigation (Dev Shortcut)

To test each role's navigator without a real backend in Phase 1,
temporarily hardcode a role in `src/store/authStore.ts`
inside the `hydrate()` function:

```ts
// TEMP: remove before Phase 2
set((state) => {
  state.isAuthenticated = true;
  state.role = 'Merchant'; // or 'Driver' | 'Admin'
  state.isHydrated = true;
});
```

You will see the correct dashboard + bottom tabs for that role.

---

## Architecture Summary

```
src/
├── api/
│   ├── client.ts        ← Axios instance, JWT attach, auto-refresh
│   ├── endpoints.ts     ← All 45 API endpoints as typed constants
│   ├── types.ts         ← All DTOs (mirrors .NET backend)
│   └── index.ts
├── components/
│   └── common/
│       ├── AppText.tsx       ← Typed typography wrapper
│       ├── AppCard.tsx       ← Design system card
│       ├── PlaceholderScreen.tsx
│       └── index.ts
├── features/
│   ├── auth/screens/LoginScreen.tsx          ← Phase 2
│   ├── merchant/screens/MerchantDashboard.tsx ← Phase 4
│   ├── driver/screens/DriverDashboard.tsx     ← Phase 5
│   └── admin/screens/AdminDashboard.tsx       ← Phase 7
├── navigation/
│   ├── types.ts              ← All param lists (fully typed)
│   ├── RootNavigator.tsx     ← Auth gate + role switch
│   ├── AuthNavigator.tsx     ← Stack: Login, Register, OTP…
│   ├── MerchantNavigator.tsx ← Tabs + Stack
│   ├── DriverNavigator.tsx   ← Tabs + Stack
│   └── AdminNavigator.tsx    ← Tabs + Stack
├── hooks/
│   └── useAuth.ts            ← Auth actions hook
├── store/
│   └── authStore.ts          ← Zustand + Immer auth state
├── theme/
│   ├── colors.ts             ← Full color palette
│   ├── typography.ts         ← Type scale (15 variants)
│   ├── spacing.ts            ← 4px base unit scale
│   ├── shadows.ts            ← Platform-aware shadows
│   └── index.ts
└── utils/
    ├── secureStorage.ts      ← Keychain wrapper (encrypted)
    └── tokenUtils.ts         ← JWT decode + expiry helpers
```

---

## State Management Decision: Zustand vs Redux Toolkit

| Criterion | Zustand ✅ (chosen) | Redux Toolkit |
|-----------|---------------------|---------------|
| Bundle size | ~1 KB | ~11 KB |
| Boilerplate | None | Slices + reducers |
| Immer support | Built-in middleware | Built-in |
| DevTools | ✅ (via middleware) | ✅ |
| TypeScript | Excellent | Excellent |
| React Native | ✅ | ✅ |
| Learning curve | Low | Medium |

For a logistics app where state is domain-specific (auth, loads, trips, earnings) and not deeply nested, Zustand is the right call.

---

## Backend Integration Notes

- **Android Emulator** base URL: `http://10.0.2.2:7054/api`
- **Axios** automatically attaches JWT + handles 401 → refresh
- **SignalR** hub: `/hubs/tracking` (Phase 6)
- **M-Pesa** flow: `POST /merchant/loads/{id}/payment` → poll status (Phase 4)
- **JWT role claim**: `user_type` field decoded via `jwt-decode`

---

## What's Next

| Phase | Description |
|-------|-------------|
| ✅ 1 | Project Setup + Architecture (DONE) |
| 2 | Authentication & Role Routing |
| 3 | Core Layout & Dashboard Framework |
| 4 | Merchant Flow |
| 5 | Driver Flow |
| 6 | Real-Time (SignalR) + Push Notifications |
| 7 | Production Hardening |

---

> Reply **"Phase 2 ready"** to continue to Authentication & Role-Based Routing.
