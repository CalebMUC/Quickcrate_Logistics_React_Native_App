/**
 * Quickcrate Express — Navigation Type Definitions
 *
 * All route param lists are defined here.
 * Import these types in screen components to get typed
 * `navigation` and `route` props.
 *
 * Usage in a screen:
 *   import { NativeStackScreenProps } from '@react-navigation/native-stack';
 *   import { MerchantTabParamList } from '@navigation/types';
 *
 *   type Props = NativeStackScreenProps<MerchantTabParamList, 'LoadDetails'>;
 */

import { NavigatorScreenParams } from '@react-navigation/native';

// ─── Auth Stack ───────────────────────────────────────────────

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
  RegisterMerchant: undefined;
  RegisterDriver: undefined;
  /** phoneNumber sent so OTP screen knows which number to show */
  VerifyPhone: { phoneNumber: string };
  ForgotPassword: undefined;
  /** phoneNumber sent after OTP verified on forgot-password flow */
  ResetPassword: { phoneNumber: string };
};

// ─── Merchant Tabs ────────────────────────────────────────────

export type MerchantTabParamList = {
  MerchantDashboard: undefined;
  Loads: { filterStatus?: string } | undefined;
  CreateLoad: undefined;
  Notifications: undefined;
  MerchantProfile: undefined;
};

// ─── Merchant Stack (wraps tabs for deep-link screens) ────────

export type MerchantStackParamList = {
  MerchantTabs: NavigatorScreenParams<MerchantTabParamList>;
  LoadDetails: { loadId: string };
  TrackLoad: { loadId: string; trackingCode: string };
  AssignDriver: { loadId: string };
  MakePayment: { loadId: string; amountKES: number; phoneNumber: string; routeLabel?: string; trackingCode?: string; driverName?: string; isCounterOffer?: boolean; originalOfferKES?: number };
  RateDriver: { loadId: string; driverId: string };
  RaiseDispute: { loadId: string };
};

// ─── Driver Tabs ──────────────────────────────────────────────

export type DriverTabParamList = {
  DriverDashboard: undefined;
  AvailableLoads: undefined;
  MyTrips: undefined;
  Earnings: undefined;
  DriverProfile: undefined;
};

// ─── Driver Stack ─────────────────────────────────────────────

export type DriverStackParamList = {
  DriverTabs: NavigatorScreenParams<DriverTabParamList>;
  LoadBid: { loadId: string };
  ActiveTrip: { loadId: string };
  UploadProof: { loadId: string };
  DriverDocuments: undefined;
  AddTruck: undefined;
};

// ─── Admin Tabs ───────────────────────────────────────────────

export type AdminTabParamList = {
  AdminDashboard: undefined;
  PendingDrivers: undefined;
  PendingTrucks: undefined;
  AdminProfile: undefined;
};

// ─── Admin Stack ─────────────────────────────────────────────

export type AdminStackParamList = {
  AdminTabs: NavigatorScreenParams<AdminTabParamList>;
  DriverReview: { driverId: string };
  TruckReview: { truckId: string };
};

// ─── Root Stack ───────────────────────────────────────────────

export type RootStackParamList = {
  Auth: NavigatorScreenParams<AuthStackParamList>;
  MerchantApp: NavigatorScreenParams<MerchantStackParamList>;
  DriverApp: NavigatorScreenParams<DriverStackParamList>;
  AdminApp: NavigatorScreenParams<AdminStackParamList>;
};
