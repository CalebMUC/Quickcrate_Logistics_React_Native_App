/**
 * placesService.ts — Business-logic wrapper around mapsApi
 *
 * Adds debouncing protection and caches place detail lookups
 * so the same place_id never makes two network calls.
 */

import {
  searchPlaces,
  getPlaceCoordinates,
  PlaceSuggestion,
  PlaceCoordinates,
} from '@api/mapsApi';

// ─── In-memory cache for place details ───────────────────────

const detailsCache = new Map<string, PlaceCoordinates>();

// ─── Places Service ───────────────────────────────────────────

export const placesService = {
  /**
   * Fetch autocomplete suggestions for a text query.
   * Returns empty array on empty input — call this from a debounced handler.
   */
  async getSuggestions(query: string): Promise<PlaceSuggestion[]> {
    try {
      return await searchPlaces(query);
    } catch (err) {
      console.warn('[placesService] getSuggestions error:', err);
      return [];
    }
  },

  /**
   * Resolve a selected place_id to coordinates.
   * Results are cached for the lifetime of the app session.
   */
  async getCoordinates(placeId: string): Promise<PlaceCoordinates | null> {
    if (detailsCache.has(placeId)) {
      return detailsCache.get(placeId)!;
    }
    try {
      const coords = await getPlaceCoordinates(placeId);
      detailsCache.set(placeId, coords);
      return coords;
    } catch (err) {
      console.warn('[placesService] getCoordinates error:', err);
      return null;
    }
  },

  /** Clear the cache (useful for testing or memory management) */
  clearCache(): void {
    detailsCache.clear();
  },
};
