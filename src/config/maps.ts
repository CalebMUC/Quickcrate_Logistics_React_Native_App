/**
 * Quickcrate Express — Maps Configuration
 *
 * Replace GOOGLE_MAPS_API_KEY with your real key from Google Cloud Console.
 * Required APIs to enable:
 *   • Maps SDK for Android
 *   • Places API
 *
 * https://console.cloud.google.com
 */

import { AppConfig } from '@config/appConfig';

// Sourced from .env / .env.staging / .env.production
export const GOOGLE_MAPS_API_KEY = AppConfig.googleMapsApiKey;

export const PLACES_BASE_URL =
  'https://maps.googleapis.com/maps/api/place';
