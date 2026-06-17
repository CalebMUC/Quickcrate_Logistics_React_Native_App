/**
 * trackingHub — Phase 6
 *
 * Singleton SignalR connection to /hubs/tracking.
 * Screens call connect() / joinLoadRoom() on mount and
 * leaveLoadRoom() / disconnect() on unmount.
 */

import {
  HubConnection,
  HubConnectionBuilder,
  HubConnectionState,
  LogLevel,
} from '@microsoft/signalr';
import { useAuthStore } from '@store/authStore';

// ─── Event payload types ──────────────────────────────────────

export interface DriverLocationUpdate {
  loadId: string;
  driverId: string;
  latitude: number;
  longitude: number;
  heading: number;
  speedKmh: number;
  timestamp: string;
}

export interface LoadStatusUpdate {
  loadId: string;
  status: string;
  message: string;
  timestamp: string;
}

// ─── Hub event names (must match backend) ────────────────────

const EV_LOCATION = 'LocationUpdated';
const EV_STATUS   = 'LoadStatusUpdated';

// ─── TrackingHub class ────────────────────────────────────────

class TrackingHub {
  private _connection: HubConnection;

  constructor() {
    this._connection = new HubConnectionBuilder()
      .withUrl('http://127.0.0.1:5231/hubs/tracking', {
        accessTokenFactory: () =>
          useAuthStore.getState().accessToken ?? '',
      })
      .withAutomaticReconnect([0, 2000, 5000, 10000, 30000])
      .configureLogging(LogLevel.Warning)
      .build();
  }

  // ── Lifecycle ───────────────────────────────────────────────

  async connect(): Promise<void> {
    if (
      this._connection.state === HubConnectionState.Connected ||
      this._connection.state === HubConnectionState.Connecting ||
      this._connection.state === HubConnectionState.Reconnecting
    ) {
      return;
    }
    await this._connection.start();
  }

  async disconnect(): Promise<void> {
    if (this._connection.state === HubConnectionState.Disconnected) return;
    await this._connection.stop();
  }

  // ── Groups ──────────────────────────────────────────────────

  async joinLoadRoom(loadId: string): Promise<void> {
    await this._connection.invoke('JoinLoadRoom', loadId);
  }

  async leaveLoadRoom(loadId: string): Promise<void> {
    if (this._connection.state !== HubConnectionState.Connected) return;
    await this._connection.invoke('LeaveLoadRoom', loadId);
  }

  // ── Event subscriptions ─────────────────────────────────────

  onLocationUpdate(cb: (update: DriverLocationUpdate) => void): void {
    this._connection.on(EV_LOCATION, cb);
  }

  offLocationUpdate(): void {
    this._connection.off(EV_LOCATION);
  }

  onStatusChange(cb: (update: LoadStatusUpdate) => void): void {
    this._connection.on(EV_STATUS, cb);
  }

  offStatusChange(): void {
    this._connection.off(EV_STATUS);
  }

  onReconnecting(cb: () => void): void {
    this._connection.onreconnecting(() => cb());
  }

  onReconnected(cb: () => void): void {
    this._connection.onreconnected(() => cb());
  }

  onClose(cb: () => void): void {
    this._connection.onclose(() => cb());
  }

  get state(): HubConnectionState {
    return this._connection.state;
  }
}

// ─── Singleton export ─────────────────────────────────────────

export const trackingHub = new TrackingHub();
