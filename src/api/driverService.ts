/**
 * driverService — Phase 5
 *
 * All REST calls for the Driver role.
 * Every method returns the raw AxiosResponse so callers can
 * destructure `{ data }` exactly like merchantService.
 */

import { apiClient } from './client';
import { API_ENDPOINTS } from './endpoints';
import {
  AvailableLoad,
  ActiveTrip,
  DriverEarnings,
  DriverDocument,
  Truck,
  LoadStatus,
  VehicleType,
} from './types';

// ─── Paginated wrapper ────────────────────────────────────────
export interface PaginatedResponse<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// ─── Truck creation payload ───────────────────────────────────
export interface CreateTruckPayload {
  plateNumber: string;
  vehicleType: VehicleType;
  capacityTons: number;
  make: string;
  model: string;
  year: number;
  color: string;
  insuranceCompany: string;
  insurancePolicyNumber?: string;
  insuranceExpiryDate: string; // ISO date string
}

// ─── Accept load payload ─────────────────────────────────────
export interface AcceptLoadPayload {
  loadId: string;
  truckId: string;
  counterOfferAmountKES?: number;
  notes?: string;
}
export interface LocationPayload {
  loadId: string;
  latitude: number;
  longitude: number;
  speed?: number;
  heading?: number;
}

export interface PerLoadLocationPayload {
  latitude: number;
  longitude: number;
  heading: number;
  speedKmh: number;
}

export const driverService = {
  /** GET /driver/loads/available */
  getAvailableLoads: (
    pageNumber = 1,
    pageSize = 15,
    vehicleType?: VehicleType,
  ) =>
    apiClient.get<PaginatedResponse<AvailableLoad>>(
      API_ENDPOINTS.DRIVER.AVAILABLE_LOADS,
      { params: { pageNumber, pageSize, vehicleType } },
    ),

  /** POST /driver/loads/accept  body: { loadId, truckId, counterOfferAmountKES?, notes? } */
  acceptLoad: (payload: AcceptLoadPayload) =>
    apiClient.post<{ message: string }>(
      API_ENDPOINTS.DRIVER.ACCEPT_LOAD,
      payload,
    ),

  /** GET /driver/trips/active — returns active + recent trips */
  getActiveTrips: () =>
    apiClient.get<{ trips: ActiveTrip[] }>(API_ENDPOINTS.DRIVER.ACTIVE_TRIPS),

  /** PATCH /driver/trips/:loadId/status  body: { status } */
  updateTripStatus: (loadId: string, status: LoadStatus) =>
    apiClient.patch<{ message: string }>(
      API_ENDPOINTS.DRIVER.TRIP_STATUS(loadId),
      { status },
    ),

  /** POST /driver/location (legacy — body includes loadId) */
  updateLocation: (payload: LocationPayload) =>
    apiClient.post<{ message: string }>(
      API_ENDPOINTS.DRIVER.LOCATION,
      payload,
    ),

  /** POST /driver/loads/:loadId/location (per-load route) */
  updateLoadLocation: (
    loadId: string,
    payload: PerLoadLocationPayload,
  ) =>
    apiClient.post<{ message: string }>(
      API_ENDPOINTS.DRIVER.LOAD_LOCATION(loadId),
      payload,
    ),

  /** GET /driver/earnings */
  getEarnings: () =>
    apiClient.get<DriverEarnings>(API_ENDPOINTS.DRIVER.EARNINGS),

  /** GET /driver/documents */
  getDocuments: () =>
    apiClient.get<DriverDocument[]>(API_ENDPOINTS.DRIVER.DOCUMENTS),

  /** GET /driver/trucks */
  getTrucks: () =>
    apiClient.get<{ trucks: Truck[] }>(API_ENDPOINTS.DRIVER.TRUCKS),

  /** POST /driver/trucks */
  addTruck: (payload: CreateTruckPayload) =>
    apiClient.post<Truck>(API_ENDPOINTS.DRIVER.TRUCKS, payload),

  /** POST /driver/availability/toggle */
  toggleAvailability: () =>
    apiClient.post<{ isAvailable: boolean; message: string }>(
      API_ENDPOINTS.DRIVER.TOGGLE_AVAILABILITY,
    ),
};
