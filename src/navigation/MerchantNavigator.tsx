/**
 * Merchant Navigator
 *
 * Structure:
 *   MerchantStackNavigator (native stack — enables modal screens, deep links)
 *     └── MerchantTabNavigator (bottom tabs)
 *           ├── Dashboard
 *           ├── Loads
 *           ├── New Load (FAB-style centre tab)
 *           ├── Notifications
 *           └── Profile
 *         + Stack-only screens (LoadDetails, TrackLoad, etc.)
 *
 * Tab icons: Phase 3 will wire up react-native-vector-icons.
 */

import React from 'react';
import { Platform, View, StyleSheet } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Ionicons from 'react-native-vector-icons/Ionicons';

import { MerchantStackParamList, MerchantTabParamList } from './types';
import { Colors, Shadows } from '@theme';

import { MerchantDashboard } from '@features/merchant/screens/MerchantDashboard';
import { MerchantProfileScreen } from '@features/merchant/screens/MerchantProfileScreen';
import { LoadsScreen } from '@features/merchant/screens/LoadsScreen';
import { CreateLoadScreen } from '@features/merchant/screens/CreateLoadScreen';
import { LoadDetailsScreen } from '@features/merchant/screens/LoadDetailsScreen';
import { TrackLoadScreen } from '@features/merchant/screens/TrackLoadScreen';
import { MakePaymentScreen } from '@features/merchant/screens/MakePaymentScreen';
import { PlaceholderScreen } from '@components/common/PlaceholderScreen';

// ─── Phase 6 placeholder screens ─────────────────────────────
const NotificationsScreen = () => <PlaceholderScreen title="Notifications" icon="🔔" phase={6} />;

// ─── Tab Navigator ────────────────────────────────────────────

const Tab = createBottomTabNavigator<MerchantTabParamList>();

const MerchantTabs: React.FC = () => (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      headerShown: false,
      tabBarActiveTintColor: Colors.tabActive,
      tabBarInactiveTintColor: Colors.tabInactive,
      tabBarStyle: styles.tabBar,
      tabBarLabelStyle: styles.tabLabel,
      tabBarIcon: ({ color, size, focused }) => {
        const icons: Record<string, [string, string]> = {
          MerchantDashboard: ['home',          'home-outline'],
          Loads:             ['cube',          'cube-outline'],
          CreateLoad:        ['add-circle',    'add-circle-outline'],
          Notifications:     ['notifications', 'notifications-outline'],
          MerchantProfile:   ['person-circle', 'person-circle-outline'],
        };
        const [active, inactive] = icons[route.name] ?? ['ellipse', 'ellipse-outline'];
        return <Ionicons name={focused ? active : inactive} size={size} color={color} />;
      },
    })}
  >
    <Tab.Screen
      name="MerchantDashboard"
      component={MerchantDashboard}
      options={{ title: 'Home' }}
    />
    <Tab.Screen
      name="Loads"
      component={LoadsScreen}
      options={{ title: 'Loads' }}
    />
    <Tab.Screen
      name="CreateLoad"
      component={CreateLoadScreen}
      options={{ title: 'New Load' }}
    />
    <Tab.Screen
      name="Notifications"
      component={NotificationsScreen}
      options={{ title: 'Alerts' }}
    />
    <Tab.Screen
      name="MerchantProfile"
      component={MerchantProfileScreen}
      options={{ title: 'Profile' }}
    />
  </Tab.Navigator>
);

// ─── Stack Navigator (wraps tabs) ────────────────────────────

const Stack = createNativeStackNavigator<MerchantStackParamList>();

export const MerchantNavigator: React.FC = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="MerchantTabs" component={MerchantTabs} />
    {/* Phase 4 screens: */}
    <Stack.Screen
      name="LoadDetails"
      component={LoadDetailsScreen}
      options={{ animation: 'slide_from_right' }}
    />
    <Stack.Screen
      name="TrackLoad"
      component={TrackLoadScreen}
      options={{ animation: 'slide_from_bottom' }}
    />
    <Stack.Screen
      name="MakePayment"
      component={MakePaymentScreen}
      options={{ animation: 'slide_from_bottom' }}
    />
  </Stack.Navigator>
);

// ─── Styles ───────────────────────────────────────────────────

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: Colors.tabBackground,
    borderTopColor: Colors.border,
    borderTopWidth: 1,
    paddingTop: 6,
    paddingBottom: Platform.OS === 'android' ? 8 : 4,
    height: Platform.OS === 'android' ? 64 : 82,
    ...Shadows.tabBar,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '500',
    marginBottom: 2,
  },
});
