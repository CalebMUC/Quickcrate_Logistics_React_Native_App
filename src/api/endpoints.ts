/**
 * Quickcrate Express — API Endpoint Map
 *
 * All 45 backend endpoints defined here as typed constants.
 * Route params are handled via factory functions to prevent string errors.
 *
 * Base URL is configured in client.ts per environment.
 */

export const API_ENDPOINTS = {
  // ─── Auth (Public) ────────────────────────────────────────
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER_MERCHANT: '/auth/register/merchant',
    REGISTER_DRIVER: '/auth/register/driver',
    VERIFY_PHONE: '/auth/verify-phone',
    REFRESH: '/auth/refresh',
    LOGOUT: '/auth/logout',
    REQUEST_PASSWORD_RESET: '/auth/request-password-reset',
    RESET_PASSWORD: '/auth/reset-password',
    ME: '/auth/me',
  },

  // ─── Driver (Role: Driver) ────────────────────────────────
  DRIVER: {
    PROFILE: '/driver/profile',
    DOCUMENTS: '/driver/documents',
    TRUCKS: '/driver/trucks',
    TOGGLE_AVAILABILITY: '/driver/availability/toggle',
    AVAILABLE_LOADS: '/driver/loads/available',
    ACCEPT_LOAD: '/driver/loads/accept',
    ACTIVE_TRIPS: '/driver/trips/active',
    TRIP_STATUS: (loadId: string) => `/driver/trips/${loadId}/status`,
    LOCATION: '/driver/location',
    LOAD_LOCATION: (loadId: string) => `/driver/loads/${loadId}/location`,
    EARNINGS: '/driver/earnings',
  },

  // ─── Merchant (Role: Merchant) ────────────────────────────
  MERCHANT: {
    LOADS: '/merchant/loads',
    LOAD_BY_ID: (loadId: string) => `/merchant/loads/${loadId}`,
    UPDATE_LOAD: (loadId: string) => `/merchant/loads/${loadId}`,
    CANCEL_LOAD: (loadId: string) => `/merchant/loads/${loadId}`,
    MATCHED_DRIVERS: (loadId: string) =>
      `/merchant/loads/${loadId}/matched-drivers`,
    FARE_ESTIMATE: '/merchant/fare-estimate',
    TRACK_PUBLIC: (trackingCode: string) =>
      `/merchant/loads/track/${trackingCode}`,
    TRACK_LOAD: (loadId: string) => `/merchant/loads/${loadId}/track`,
    CONFIRM_DELIVERY: (loadId: string) =>
      `/merchant/loads/${loadId}/confirm-delivery`,
    RATE_DRIVER: (loadId: string) =>
      `/merchant/loads/${loadId}/rate-driver`,
    DISPUTE: (loadId: string) => `/merchant/loads/${loadId}/dispute`,
    PAYMENT: (loadId: string) => `/merchant/loads/${loadId}/payment`,
    PAYMENT_STATUS: (loadId: string) =>
      `/merchant/loads/${loadId}/payment/status`,
    SHIPMENT_HISTORY: '/merchant/shipments/history',
    ANALYTICS: '/merchant/analytics',
  },

  // ─── Admin (Role: Admin) ──────────────────────────────────
  ADMIN: {
    REGISTER: '/admin/register',
    PENDING_DRIVERS: '/admin/drivers/pending',
    DRIVER_DETAILS: (driverId: string) => `/admin/drivers/${driverId}`,
    VERIFY_DRIVER: (driverId: string) =>
      `/admin/drivers/${driverId}/verify`,
    REJECT_DRIVER: (driverId: string) =>
      `/admin/drivers/${driverId}/reject`,
    PENDING_TRUCKS: '/admin/trucks/pending',
    VERIFY_TRUCK: (truckId: string) => `/admin/trucks/${truckId}/verify`,
    REJECT_TRUCK: (truckId: string) => `/admin/trucks/${truckId}/reject`,
  },

  // ─── SignalR ──────────────────────────────────────────────
  SIGNALR: {
    TRACKING_HUB: '/hubs/tracking',
  },
} as const;
