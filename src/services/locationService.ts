/**
 * locationService.ts — Driver GPS tracker
 *
 * Watches the device GPS and POSTs coordinates to
 * POST /driver/location every BROADCAST_INTERVAL_MS.
 *
 * Usage:
 *   locationService.start();   // on screen mount
 *   locationService.stop();    // on screen unmount
 */

import Geolocation, {
  GeolocationResponse,
} from '@react-native-community/geolocation';
import { apiClient } from '@api/client';
import { API_ENDPOINTS } from '@api/endpoints';
import { requestLocationPermission } from '@utils/locationPermission';

// ─── Config ───────────────────────────────────────────────────

const BROADCAST_INTERVAL_MS = 10_000; // 10 seconds

// ─── Types ────────────────────────────────────────────────────

export interface DriverLocationPayload {
  latitude: number;
  longitude: number;
}

export interface FullLocationPayload extends DriverLocationPayload {
  heading: number;
  speedKmh: number;
}

// ─── Internal state ───────────────────────────────────────────

let _watchId: number | null = null;
let _broadcastTimer: ReturnType<typeof setInterval> | null = null;
let _lastPosition: GeolocationResponse | null = null;
let _activeLoadId: string | null = null;

// ─── API call ─────────────────────────────────────────────────

/**
 * POST /driver/location  (global driver location — backend updates
 * the driver's last-known position for dispatch matching)
 */
async function broadcastLocation(): Promise<void> {
  if (!_lastPosition || !_activeLoadId) return;
  const { latitude, longitude } = _lastPosition.coords;
  try {
    await apiClient.post<void>(API_ENDPOINTS.DRIVER.LOAD_LOCATION(_activeLoadId), {
      latitude,
      longitude,
      heading: 0,
      speedKmh: (_lastPosition.coords.speed ?? 0) * 3.6,
    });
  } catch (err) {
    // Silent — non-critical, next tick will retry
    console.warn('[locationService] broadcast failed:', err);
  }
}

// ─── Public API ───────────────────────────────────────────────

export const locationService = {
  /** Start watching GPS and broadcasting every 10 s */
  async start(loadId: string): Promise<boolean> {
    _activeLoadId = loadId;
    const granted = await requestLocationPermission();
    if (!granted) return false;

    // Watch position for fresh coordinates
    _watchId = Geolocation.watchPosition(
      (pos: GeolocationResponse) => {
        _lastPosition = pos;
      },
      err => console.warn('[locationService] watchPosition error:', err),
      { enableHighAccuracy: true, distanceFilter: 10 },
    );

    // Broadcast on interval
    broadcastLocation(); // immediate first send
    _broadcastTimer = setInterval(broadcastLocation, BROADCAST_INTERVAL_MS);

    return true;
  },

  /** Stop broadcasting and clear GPS watch */
  stop(): void {
    if (_watchId !== null) {
      Geolocation.clearWatch(_watchId);
      _watchId = null;
    }
    if (_broadcastTimer !== null) {
      clearInterval(_broadcastTimer);
      _broadcastTimer = null;
    }
    _lastPosition = null;
  },

  /** Get the most recent position (may be null before first fix) */
  getLastPosition(): GeolocationResponse | null {
    return _lastPosition;
  },

  /** True if currently broadcasting */
  get isRunning(): boolean {
    return _broadcastTimer !== null;
  },
};
