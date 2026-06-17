/**
 * mapsApi.ts — Raw Google Maps REST calls
 *
 * Uses axios (same install as the main apiClient) but a separate
 * instance that targets Google's API directly — no auth header.
 *
 * Endpoints used:
 *   • Places Autocomplete  — suggests locations as the user types
 *   • Place Details        — converts a place_id to lat/lng
 */

import axios from 'axios';
import { GOOGLE_MAPS_API_KEY, PLACES_BASE_URL } from '@config/maps';

// ─── Types ────────────────────────────────────────────────────

export interface PlaceSuggestion {
  place_id: string;
  description: string;
}

export interface PlaceCoordinates {
  placeId: string;
  formattedAddress: string;
  latitude: number;
  longitude: number;
}

// Internal: Google API shapes
interface AutocompleteResult {
  place_id: string;
  description: string;
}

interface GoogleAutocompleteResponse {
  status: string;
  predictions: AutocompleteResult[];
  error_message?: string;
}

interface GooglePlaceDetailsResponse {
  status: string;
  result: {
    name: string;
    formatted_address: string;
    geometry: {
      location: { lat: number; lng: number };
    };
  };
  error_message?: string;
}

// ─── Separate axios instance for Google APIs ──────────────────

const googleClient = axios.create({ timeout: 10_000 });

// ─── 1. Places Autocomplete ───────────────────────────────────

/**
 * Returns up to 5 location suggestions for a user query.
 * Restricted to Kenya (components=country:ke).
 *
 * @example
 *   const suggestions = await searchPlaces('Sarit');
 *   // [{ place_id: 'ChIJ...', description: 'Sarit Centre, Westlands...' }]
 */
export async function searchPlaces(query: string): Promise<PlaceSuggestion[]> {
  if (!query.trim() || query.trim().length < 2) return [];

  const { data } = await googleClient.get<GoogleAutocompleteResponse>(
    `${PLACES_BASE_URL}/autocomplete/json`,
    {
      params: {
        input: query,
        components: 'country:ke',
        key: GOOGLE_MAPS_API_KEY,
      },
    },
  );

  if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
    throw new Error(
      `Places Autocomplete error: ${data.status}${
        data.error_message ? ` — ${data.error_message}` : ''
      }`,
    );
  }

  return (data.predictions ?? []).slice(0, 5).map(p => ({
    place_id: p.place_id,
    description: p.description,
  }));
}

// ─── 2. Place Details ─────────────────────────────────────────

/**
 * Converts a Google place_id into lat/lng + formatted address.
 *
 * @example
 *   const coords = await getPlaceCoordinates('ChIJ...');
 *   // { latitude: -1.26, longitude: 36.80, formattedAddress: 'Sarit Centre...' }
 */
export async function getPlaceCoordinates(
  placeId: string,
): Promise<PlaceCoordinates> {
  const { data } = await googleClient.get<GooglePlaceDetailsResponse>(
    `${PLACES_BASE_URL}/details/json`,
    {
      params: {
        place_id: placeId,
        fields: 'geometry,name,formatted_address',
        key: GOOGLE_MAPS_API_KEY,
      },
    },
  );

  if (data.status !== 'OK') {
    throw new Error(
      `Place Details error: ${data.status}${
        data.error_message ? ` — ${data.error_message}` : ''
      }`,
    );
  }

  return {
    placeId,
    formattedAddress: data.result.formatted_address,
    latitude: data.result.geometry.location.lat,
    longitude: data.result.geometry.location.lng,
  };
}
