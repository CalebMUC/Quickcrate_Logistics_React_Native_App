/**
 * react-native-dotenv TypeScript declarations
 * Declares all variables exported from the @env virtual module.
 */
declare module '@env' {
  export const APP_ENV: 'development' | 'staging' | 'production' | undefined;
  export const API_BASE_URL: string | undefined;
  export const SIGNALR_HUB_URL: string | undefined;
  export const GOOGLE_MAPS_API_KEY: string | undefined;
  export const API_TIMEOUT_MS: string | undefined; // env vars are always strings; parse with Number()
}
