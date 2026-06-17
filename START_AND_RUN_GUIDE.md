# Quickcrate Express — Start & Run Guide

This guide walks you through getting the app running on an Android emulator or physical device from scratch.

---

## Prerequisites

Install the following tools before anything else:

| Tool | Required Version | Download |
|---|---|---|
| Node.js | ≥ 18.x | https://nodejs.org |
| JDK | 17 (LTS) | https://adoptium.net |
| Android Studio | Latest | https://developer.android.com/studio |
| React Native CLI | Latest | `npm install -g @react-native-community/cli` |

> Ensure at least **8 GB of free disk space** — React Native + Android SDK + node_modules requires ~6 GB.

---

## Step 1 — Configure Environment Variables (System-Level)

### Set `ANDROID_HOME`

**Windows:**
1. Open **System Properties → Environment Variables**
2. Add a new **System Variable**:
   - Variable: `ANDROID_HOME`
   - Value: `C:\Users\<YourName>\AppData\Local\Android\Sdk`
3. Add to the `Path` variable:
   ```
   %ANDROID_HOME%\tools
   %ANDROID_HOME%\platform-tools
   %ANDROID_HOME%\emulator
   ```

### Set `JAVA_HOME`

- Variable: `JAVA_HOME`
- Value: Path to your JDK 17 install (e.g. `C:\Program Files\Eclipse Adoptium\jdk-17.x.x`)
- Add to `Path`: `%JAVA_HOME%\bin`

Verify both are set correctly:
```bash
java -version       # should print 17.x.x
adb version         # should print Android Debug Bridge
```

---

## Step 2 — Install Android SDK Components

Open **Android Studio → SDK Manager** and install:

| Component | Version |
|---|---|
| Android SDK Platform | API 33 (Android 13) |
| Android SDK Build-Tools | 33.0.0 |
| Android Emulator | Latest |
| Intel HAXM (Intel CPU) or AMD-V (AMD CPU) | Latest |

---

## Step 3 — Create an Android Virtual Device (Emulator)

1. In Android Studio, open **Device Manager → Create Virtual Device**
2. Select a phone (e.g. **Pixel 6**)
3. Choose system image: **API 33 (Android 13, x86_64)**
4. Finish and **start the emulator**

You can verify it is running with:
```bash
adb devices
# Output: emulator-5554   device
```

---

## Step 4 — Set Up the `.env` File

Copy the example environment file and fill in your values:

```bash
cp .env.example .env
```

Open `.env` and configure:

```env
# Android Emulator uses 10.0.2.2 to reach your PC's localhost
API_BASE_URL=http://10.0.2.2:5231/api
SIGNALR_HUB_URL=http://10.0.2.2:5231/hubs/tracking

APP_ENV=development

# Get from Google Cloud Console (Maps SDK for Android + Places API)
GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here
```

> If you do not have a Google Maps API key yet, the map screens will not render.  
> Get one at: https://console.cloud.google.com

---

## Step 5 — Install Dependencies

```bash
npm install
```

This installs all packages declared in `package.json`, including:
- React Navigation (stack + tabs)
- Zustand + Immer (state management)
- Axios (HTTP client with auto JWT refresh)
- react-native-keychain (encrypted token storage)
- @microsoft/signalr (real-time tracking)
- react-native-maps, react-native-reanimated, etc.

---

## Step 6 — Apply Native Android Patches

### react-native-vector-icons

Add this line to the **bottom** of `android/app/build.gradle`:

```gradle
apply from: "../../node_modules/react-native-vector-icons/fonts.gradle"
```

### Verify `local.properties`

The file `android/local.properties` must point to your SDK. If it doesn't exist:

```bash
echo sdk.dir=C\:\\Users\\<YourName>\\AppData\\Local\\Android\\Sdk > android/local.properties
```

---

## Step 7 — Start the Metro Bundler

Open a terminal in the project root and run:

```bash
npm start
```

Or to clear the cache (useful after installing new packages):

```bash
npm run start:reset
```

Leave this terminal running. Metro is the JavaScript bundler that serves the app.

---

## Step 8 — Run on Android

With the emulator running and Metro started, open a **second terminal**:

```bash
npm run android
```

This command:
1. Compiles the native Android module (Gradle build)
2. Installs the APK on the emulator
3. Launches the app and connects to Metro

The app opens at the **Login screen** (no stored token = unauthenticated state).

---

## Step 9 — Test Role-Based Navigation Without a Backend

To preview each role's dashboard without a running backend, temporarily hardcode a user role in `src/store/authStore.ts` inside the `hydrate()` function:

```ts
// TEMP — remove before connecting real backend
set((state) => {
  state.isAuthenticated = true;
  state.role = 'Merchant'; // or 'Driver' | 'Admin'
  state.isHydrated = true;
});
```

Available roles: `Merchant` | `Driver` | `Admin`

---

## Useful Scripts

| Command | Purpose |
|---|---|
| `npm start` | Start Metro bundler |
| `npm run start:reset` | Start Metro with cleared cache |
| `npm run android` | Build & run on Android emulator/device |
| `npm run lint` | Run ESLint on all `.ts` / `.tsx` files |
| `npm run type-check` | Run TypeScript compiler check (no emit) |
| `npm test` | Run Jest unit tests |
| `npm run clean` | Clean React Native build artifacts |

---

## Running on a Physical Android Device

1. Enable **Developer Options** on the device (tap Build Number 7 times)
2. Enable **USB Debugging**
3. Connect via USB
4. Confirm the prompt on the device
5. Verify it appears: `adb devices`
6. Run `npm run android` — it will target the physical device

---

## Common Issues & Fixes

| Problem | Fix |
|---|---|
| `SDK location not found` | Create `android/local.properties` with `sdk.dir=...` |
| `JAVA_HOME is not set` | Set `JAVA_HOME` in System Environment Variables |
| `adb: command not found` | Add `%ANDROID_HOME%\platform-tools` to `Path` |
| Metro bundler port in use | Kill port 8081: `npx kill-port 8081` |
| `Unable to load script` | Make sure Metro is running (`npm start`) |
| Map screen blank | Add a valid `GOOGLE_MAPS_API_KEY` to `.env` |
| SignalR 404 error | The .NET backend needs the `/hubs/tracking` route — see `SIGNALR_BACKEND_GUIDE.md` |
| App shows only Login | Expected — no stored token. Use the hardcode trick in Step 9 to skip auth |
| Gradle build fails | Run `cd android && ./gradlew clean`, then retry `npm run android` |

---

## Project Structure Summary

```
src/
├── api/          — Axios client, all 45 API endpoints, TypeScript DTOs
├── components/   — Shared UI: AppText, AppCard, PlaceholderScreen
├── config/       — AppConfig (env vars), Maps config
├── features/     — Screen code per role (auth, merchant, driver, admin)
├── hooks/        — useAuth, useLoadTracking
├── navigation/   — RootNavigator + role-specific navigators
├── services/     — Location, Places, SignalR hub
├── store/        — Zustand auth store
├── theme/        — Colors, typography, spacing, shadows
└── utils/        — Secure storage (Keychain), JWT helpers
```

---

## Backend Connection

| Setting | Android Emulator | Physical Device / LAN |
|---|---|---|
| API Base URL | `http://10.0.2.2:<port>/api` | `http://<your-PC-LAN-IP>:<port>/api` |
| SignalR Hub URL | `http://10.0.2.2:<port>/hubs/tracking` | `http://<your-PC-LAN-IP>:<port>/hubs/tracking` |

> `10.0.2.2` is the Android emulator's alias for the host machine's `localhost`.  
> For a physical device connected to the same Wi-Fi, use your PC's local IP (e.g. `192.168.1.x`).

For full SignalR backend setup, see [SIGNALR_BACKEND_GUIDE.md](SIGNALR_BACKEND_GUIDE.md).
