/**
 * Driver Navigator
 *
 * Tab structure:
 *   Home (Dashboard) | Browse (Available Loads) | Trips | Earnings | Profile
 *
 * Stack-only screens: LoadBid, ActiveTrip, UploadProof, AddTruck, Documents
 */

import React from 'react';
import { Platform, StyleSheet } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Ionicons from 'react-native-vector-icons/Ionicons';

import { DriverStackParamList, DriverTabParamList } from './types';
import { Colors, Shadows } from '@theme';

import { DriverDashboard } from '@features/driver/screens/DriverDashboard';
import { DriverProfileScreen } from '@features/driver/screens/DriverProfileScreen';
import { AvailableLoadsScreen } from '@features/driver/screens/AvailableLoadsScreen';
import { MyTripsScreen } from '@features/driver/screens/MyTripsScreen';
import { EarningsScreen } from '@features/driver/screens/EarningsScreen';
import { ActiveTripScreen } from '@features/driver/screens/ActiveTripScreen';
import { DriverTripScreen } from '@features/driver/screens/DriverTripScreen';
import { LoadBidScreen } from '@features/driver/screens/LoadBidScreen';
import { UploadProofScreen } from '@features/driver/screens/UploadProofScreen';
import { DriverDocumentsScreen } from '@features/driver/screens/DriverDocumentsScreen';
import { AddTruckScreen } from '@features/driver/screens/AddTruckScreen';

// No Phase 5 placeholders remain — all screens implemented.

// ─── Tab Navigator ────────────────────────────────────────────

const Tab = createBottomTabNavigator<DriverTabParamList>();

const DriverTabs: React.FC = () => (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      headerShown: false,
      tabBarActiveTintColor: Colors.tabActive,
      tabBarInactiveTintColor: Colors.tabInactive,
      tabBarStyle: styles.tabBar,
      tabBarLabelStyle: styles.tabLabel,
      tabBarIcon: ({ color, size, focused }) => {
        const icons: Record<string, [string, string]> = {
          DriverDashboard:  ['home',          'home-outline'],
          AvailableLoads:   ['search',        'search-outline'],
          MyTrips:          ['car',           'car-outline'],
          Earnings:         ['wallet',        'wallet-outline'],
          DriverProfile:    ['person-circle', 'person-circle-outline'],
        };
        const [active, inactive] = icons[route.name] ?? ['ellipse', 'ellipse-outline'];
        return <Ionicons name={focused ? active : inactive} size={size} color={color} />;
      },
    })}
  >
    <Tab.Screen
      name="DriverDashboard"
      component={DriverDashboard}
      options={{ title: 'Home' }}
    />
    <Tab.Screen
      name="AvailableLoads"
      component={AvailableLoadsScreen}
      options={{ title: 'Browse' }}
    />
    <Tab.Screen
      name="MyTrips"
      component={MyTripsScreen}
      options={{ title: 'Trips' }}
    />
    <Tab.Screen
      name="Earnings"
      component={EarningsScreen}
      options={{ title: 'Earnings' }}
    />
    <Tab.Screen
      name="DriverProfile"
      component={DriverProfileScreen}
      options={{ title: 'Profile' }}
    />
  </Tab.Navigator>
);

// ─── Stack Navigator ─────────────────────────────────────────

const Stack = createNativeStackNavigator<DriverStackParamList>();

export const DriverNavigator: React.FC = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="DriverTabs" component={DriverTabs} />
    <Stack.Screen
      name="LoadBid"
      component={LoadBidScreen}
      options={{ animation: 'slide_from_bottom' }}
    />
    <Stack.Screen
      name="ActiveTrip"
      component={DriverTripScreen}
      options={{ animation: 'slide_from_right', headerShown: false }}
    />
    <Stack.Screen
      name="UploadProof"
      component={UploadProofScreen}
      options={{ animation: 'slide_from_bottom' }}
    />
    <Stack.Screen
      name="DriverDocuments"
      component={DriverDocumentsScreen}
      options={{ animation: 'slide_from_right' }}
    />
    <Stack.Screen
      name="AddTruck"
      component={AddTruckScreen}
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
