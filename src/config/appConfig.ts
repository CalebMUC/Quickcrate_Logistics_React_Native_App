/**
 * Quickcrate Express — Centralized Environment Config
 *
 * Single import for all environment-specific values.
 * Values come from .env (dev), .env.staging, .env.production
 * via react-native-config and are baked into the native build.
 *
 * Usage:
 *   import { AppConfig } from '@config/appConfig';
 *   AppConfig.apiBaseUrl   // "https://api.quickcrate.com/api"
 *   AppConfig.isDev        // false in production
 */
import {
  APP_ENV,
  API_BASE_URL,
  SIGNALR_HUB_URL,
  API_TIMEOUT_MS,
  GOOGLE_MAPS_API_KEY,
} from '@env';

const env = APP_ENV ?? 'development';

export const AppConfig = {
  // ── Environment ─────────────────────────────────────────
  env,
  isDev:        env === 'development',
  isStaging:    env === 'staging',
  isProd:       env === 'production',

  // ── API ──────────────────────────────────────────────────
  apiBaseUrl:   API_BASE_URL     ?? 'http://127.0.0.1:5231/api',
  signalrHubUrl: SIGNALR_HUB_URL ?? 'http://127.0.0.1:5231/hubs/tracking',

  // ── Timeouts ─────────────────────────────────────────────
  // env vars are strings; parse explicitly with a safe fallback
  apiTimeoutMs: Number(API_TIMEOUT_MS) || (env === 'production' ? 20_000 : 60_000),

  // ── Maps ─────────────────────────────────────────────────
  googleMapsApiKey: GOOGLE_MAPS_API_KEY ?? '',
} as const;
