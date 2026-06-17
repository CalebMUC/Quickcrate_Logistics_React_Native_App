/**
 * loadApi.ts — Load creation with real GPS coordinates
 *
 * Wraps POST /merchant/loads with typed coordinate fields.
 * The merchant picks real places via PlaceSearchInput; coordinates
 * come from getPlaceCoordinates() in placesService.
 */

import { apiClient } from '@api/client';
import { API_ENDPOINTS } from '@api/endpoints';
import { VehicleType } from '@api/types';

// ─── Types ────────────────────────────────────────────────────

export interface CreateLoadWithCoordsPayload {
  // Route — real coordinates from Google Place Details
  pickupLatitude: number;
  pickupLongitude: number;
  pickupAddress: string;
  pickupCity: string;
  dropoffLatitude: number;
  dropoffLongitude: number;
  dropoffAddress: string;
  dropoffCity: string;
  pickupDate: string; // ISO date string: "2026-03-15"

  // Cargo
  title: string;
  cargoDescription: string;
  weightTons: number;
  requiredVehicleType: VehicleType;
  offerAmountKES: number;
  isFragile?: boolean;
  requiresRefrigeration?: boolean;
  specialInstructions?: string;
}

export interface CreateLoadResponse {
  loadId: string;
  trackingCode: string;
  status: string;
  estimatedFare: number;
}

// ─── API function ─────────────────────────────────────────────

/**
 * Create a new freight load.
 *
 * @example
 *   const load = await createLoad({
 *     pickupLatitude: -1.2921,
 *     pickupLongitude: 36.8219,
 *     pickupAddress: 'Sarit Centre, Westlands',
 *     pickupCity: 'Nairobi',
 *     dropoffLatitude: -4.0435,
 *     dropoffLongitude: 39.6682,
 *     dropoffAddress: 'Mombasa City Hall',
 *     dropoffCity: 'Mombasa',
 *     pickupDate: '2026-03-20',
 *     title: 'Office Furniture',
 *     cargoDescription: '12 desks, 20 chairs',
 *     weightTons: 3.5,
 *     requiredVehicleType: 'MediumTruck',
 *     offerAmountKES: 15000,
 *   });
 */
export async function createLoad(
  payload: CreateLoadWithCoordsPayload,
): Promise<CreateLoadResponse> {
  const { data } = await apiClient.post<CreateLoadResponse>(
    API_ENDPOINTS.MERCHANT.LOADS,
    payload,
  );
  return data;
}
