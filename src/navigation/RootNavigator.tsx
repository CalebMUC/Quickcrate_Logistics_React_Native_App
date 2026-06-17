/**
 * Quickcrate Express — Root Navigator
 *
 * Decides what to render based on auth state + role:
 *
 *   Not authenticated  → AuthNavigator (Login, Register, OTP…)
 *   Role = Merchant    → MerchantNavigator
 *   Role = Driver      → DriverNavigator
 *   Role = Admin       → AdminNavigator
 *
 * The `isHydrated` gate prevents a flash of the Login screen
 * before Keychain is checked on cold start.
 */

import React, { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { RootStackParamList } from './types';
import { AuthNavigator } from './AuthNavigator';
import { MerchantNavigator } from './MerchantNavigator';
import { DriverNavigator } from './DriverNavigator';
import { AdminNavigator } from './AdminNavigator';
import { useAuthStore } from '@store/authStore';
import { setOnTokenExpiredCallback } from '@api/client';
import { Colors } from '@theme';

const Stack = createNativeStackNavigator<RootStackParamList>();

export const RootNavigator: React.FC = () => {
  const { isAuthenticated, isHydrated, role, hydrate, logout } =
    useAuthStore();

  // ── Boot: read stored tokens on first mount ────────────────
  useEffect(() => {
    hydrate();
  }, [hydrate]);

  // ── Wire logout callback for Axios 401 failures ────────────
  useEffect(() => {
    setOnTokenExpiredCallback(() => {
      logout();
    });
  }, [logout]);

  // ── Loading splash while Keychain is being read ────────────
  if (!isHydrated) {
    return (
      <View style={styles.splash}>
        <View style={styles.logoBox}>
          <ActivityIndicator size="large" color={Colors.white} />
        </View>
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false, animation: 'fade' }}>
        {!isAuthenticated ? (
          // ── Unauthenticated ────────────────────────────────
          <Stack.Screen name="Auth" component={AuthNavigator} />
        ) : role === 'Merchant' ? (
          // ── Merchant ──────────────────────────────────────
          <Stack.Screen name="MerchantApp" component={MerchantNavigator} />
        ) : role === 'Driver' ? (
          // ── Driver ────────────────────────────────────────
          <Stack.Screen name="DriverApp" component={DriverNavigator} />
        ) : (
          // ── Admin (default for any other role) ────────────
          <Stack.Screen name="AdminApp" component={AdminNavigator} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoBox: {
    width: 80,
    height: 80,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
