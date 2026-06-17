/**
 * Admin Navigator (Mobile Lite)
 *
 * Tab structure:
 *   Overview (Dashboard) | Drivers | Trucks | Settings
 *
 * Stack screens: DriverReview, TruckReview
 */

import React from 'react';
import { Platform, StyleSheet } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { AdminStackParamList, AdminTabParamList } from './types';
import { Colors, Shadows } from '@theme';

import { AdminDashboard } from '@features/admin/screens/AdminDashboard';
import { PlaceholderScreen } from '@components/common/PlaceholderScreen';

// ─── Placeholder screens ─────────────────────────────────────
const PendingDriversScreen = () => (
  <PlaceholderScreen title="Pending Drivers" icon="🧑‍💼" phase={7} />
);
const PendingTrucksScreen = () => (
  <PlaceholderScreen title="Pending Trucks" icon="🚛" phase={7} />
);
const AdminProfileScreen = () => (
  <PlaceholderScreen title="Admin Settings" icon="⚙️" phase={7} />
);
const DriverReviewScreen = () => (
  <PlaceholderScreen title="Driver Review" icon="📋" phase={7} />
);
const TruckReviewScreen = () => (
  <PlaceholderScreen title="Truck Review" icon="🔍" phase={7} />
);

// ─── Tab Navigator ────────────────────────────────────────────

const Tab = createBottomTabNavigator<AdminTabParamList>();

const AdminTabs: React.FC = () => (
  <Tab.Navigator
    screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: Colors.tabActive,
      tabBarInactiveTintColor: Colors.tabInactive,
      tabBarStyle: styles.tabBar,
      tabBarLabelStyle: styles.tabLabel,
    }}
  >
    <Tab.Screen
      name="AdminDashboard"
      component={AdminDashboard}
      options={{ title: 'Overview' }}
    />
    <Tab.Screen
      name="PendingDrivers"
      component={PendingDriversScreen}
      options={{ title: 'Drivers' }}
    />
    <Tab.Screen
      name="PendingTrucks"
      component={PendingTrucksScreen}
      options={{ title: 'Trucks' }}
    />
    <Tab.Screen
      name="AdminProfile"
      component={AdminProfileScreen}
      options={{ title: 'Settings' }}
    />
  </Tab.Navigator>
);

// ─── Stack Navigator ─────────────────────────────────────────

const Stack = createNativeStackNavigator<AdminStackParamList>();

export const AdminNavigator: React.FC = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="AdminTabs" component={AdminTabs} />
    <Stack.Screen
      name="DriverReview"
      component={DriverReviewScreen}
      options={{ animation: 'slide_from_right' }}
    />
    <Stack.Screen
      name="TruckReview"
      component={TruckReviewScreen}
      options={{ animation: 'slide_from_right' }}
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
