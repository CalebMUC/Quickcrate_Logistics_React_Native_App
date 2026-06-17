# Add project specific ProGuard rules here.
# By default, the flags in this file are appended to flags specified
# in /usr/local/Cellar/android-sdk/24.3.3/tools/proguard/proguard-android.txt
# You can edit the include path and order by changing the proguardFiles
# directive in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# ─── React Native ────────────────────────────────────────────
-keep class com.facebook.react.** { *; }
-keep class com.facebook.hermes.** { *; }
-keep class com.facebook.jni.** { *; }

# ─── react-native-reanimated ─────────────────────────────────
-keep class com.swmansion.reanimated.** { *; }
-keep class com.swmansion.gesturehandler.** { *; }

# ─── react-native-keychain ───────────────────────────────────
-keep class com.oblador.keychain.** { *; }

# ─── react-native-maps ───────────────────────────────────────
-keep class com.airbnb.android.react.maps.** { *; }

# ─── Kotlin / Coroutines ─────────────────────────────────────
-keep class kotlin.** { *; }
-dontwarn kotlin.**

# ─── OkHttp / Retrofit (used by Axios native layer) ─────────
-dontwarn okhttp3.**
-dontwarn okio.**

# ─── Keep JS bundle entry point ──────────────────────────────
-keep class com.QuickcrateExpress.** { *; }
