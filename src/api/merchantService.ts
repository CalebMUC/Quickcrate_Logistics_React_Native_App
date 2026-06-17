/**
 * Quickcrate Express — Merchant API Service
 * Wraps all /merchant endpoints with typed request/response.
 */

import { apiClient } from './client';
import { API_ENDPOINTS } from './endpoints';
import {
  LoadSummary,
  LoadDetail,
  LoadStatus,
  VehicleType,
  PaginatedResponse,
  FareEstimate,
  PaymentInitResponse,
  PaymentStatusResponse,
  MerchantAnalytics,
} from './types';

// ─── Request Payloads ─────────────────────────────────────────

export interface CreateLoadPayload {
  title: string;
  description: string;
  cargoType: string;
  pickupCity: string;
  pickupLocation: string;
  pickupLatitude: number;
  pickupLongitude: number;
  deliveryCity: string;
  deliveryLocation: string;
  deliveryLatitude: number;
  deliveryLongitude: number;
  weightTons: number;
  requiredVehicleType: VehicleType;
  offerAmountKES: number;
  pickupDate: string;       // ISO 8601
  isUrgent?: boolean;
  requiresInsurance?: boolean;
}

export interface FareEstimatePayload {
  pickupLatitude: number;
  pickupLongitude: number;
  deliveryLatitude: number;
  deliveryLongitude: number;
  weightTons: number;
  vehicleType: VehicleType;
}

export interface RateDriverPayload {
  rating: number;           // 1–5
  comment?: string;
}

export interface InitiatePaymentPayload {
  phoneNumber: string;      // e.g. 254700000000
}

// ─── Service ──────────────────────────────────────────────────

export const merchantService = {
  /** GET /merchant/loads?pageNumber=1&pageSize=10&status=... */
  getLoads: (pageNumber = 1, pageSize = 10, status?: LoadStatus) =>
    apiClient.get<PaginatedResponse<LoadSummary>>(API_ENDPOINTS.MERCHANT.LOADS, {
      params: { pageNumber, pageSize, ...(status ? { status } : {}) },
    }),

  /** GET /merchant/loads/:id */
  getLoadById: (loadId: string) =>
    apiClient.get<LoadDetail>(API_ENDPOINTS.MERCHANT.LOAD_BY_ID(loadId)),

  /** POST /merchant/loads */
  createLoad: (data: CreateLoadPayload) =>
    apiClient.post<LoadDetail>(API_ENDPOINTS.MERCHANT.LOADS, data),

  /** DELETE /merchant/loads/:id */
  cancelLoad: (loadId: string) =>
    apiClient.delete<{ message: string }>(
      API_ENDPOINTS.MERCHANT.CANCEL_LOAD(loadId),
    ),

  /** GET /merchant/loads/:id/track */
  getTrackingData: (loadId: string) =>
    apiClient.get<LoadDetail>(API_ENDPOINTS.MERCHANT.TRACK_LOAD(loadId)),

  /** POST /merchant/loads/:id/confirm-delivery */
  confirmDelivery: (loadId: string) =>
    apiClient.post<{ message: string }>(
      API_ENDPOINTS.MERCHANT.CONFIRM_DELIVERY(loadId),
    ),

  /** POST /merchant/loads/:id/rate-driver */
  rateDriver: (loadId: string, data: RateDriverPayload) =>
    apiClient.post<{ message: string }>(
      API_ENDPOINTS.MERCHANT.RATE_DRIVER(loadId),
      data,
    ),

  /** POST /merchant/loads/:id/payment */
  initiatePayment: (loadId: string, data: InitiatePaymentPayload) =>
    apiClient.post<PaymentInitResponse>(
      API_ENDPOINTS.MERCHANT.PAYMENT(loadId),
      data,
    ),

  /** GET /merchant/loads/:id/payment/status */
  getPaymentStatus: (loadId: string) =>
    apiClient.get<PaymentStatusResponse>(
      API_ENDPOINTS.MERCHANT.PAYMENT_STATUS(loadId),
    ),

  /** POST /merchant/fare-estimate */
  getFareEstimate: (data: FareEstimatePayload) =>
    apiClient.post<FareEstimate>(API_ENDPOINTS.MERCHANT.FARE_ESTIMATE, data),

  /** GET /merchant/analytics */
  getAnalytics: () =>
    apiClient.get<MerchantAnalytics>(API_ENDPOINTS.MERCHANT.ANALYTICS),
};
