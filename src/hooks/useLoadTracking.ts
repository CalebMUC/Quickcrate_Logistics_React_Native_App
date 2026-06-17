/**
 * useLoadTracking — Phase 6
 *
 * Connects to the SignalR tracking hub for a specific loadId.
 * Returns driver location stream, status updates, and connection state.
 */

import { useEffect, useRef, useState } from 'react';
import {
  trackingHub,
  DriverLocationUpdate,
  LoadStatusUpdate,
} from '@services/trackingHub';

export type ConnectionState =
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'disconnected';

export interface UseLoadTrackingResult {
  driverLocation: DriverLocationUpdate | null;
  statusUpdates: LoadStatusUpdate[];
  connectionState: ConnectionState;
  lastUpdated: Date | null;
}

export function useLoadTracking(loadId: string): UseLoadTrackingResult {
  const [driverLocation, setDriverLocation] =
    useState<DriverLocationUpdate | null>(null);
  const [statusUpdates, setStatusUpdates] = useState<LoadStatusUpdate[]>([]);
  const [connectionState, setConnectionState] =
    useState<ConnectionState>('connecting');
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  // Keep loadId stable in callbacks via ref
  const loadIdRef = useRef(loadId);
  loadIdRef.current = loadId;

  useEffect(() => {
    let mounted = true;

    // ── Subscribe to events ─────────────────────────────────
    trackingHub.onLocationUpdate(update => {
      if (!mounted || update.loadId !== loadIdRef.current) return;
      setDriverLocation(update);
      setLastUpdated(new Date());
    });

    trackingHub.onStatusChange(update => {
      if (!mounted || update.loadId !== loadIdRef.current) return;
      setStatusUpdates(prev => [update, ...prev]);
      setLastUpdated(new Date());
    });

    trackingHub.onReconnecting(() => {
      if (mounted) setConnectionState('reconnecting');
    });

    trackingHub.onReconnected(() => {
      if (mounted) setConnectionState('connected');
      trackingHub.joinLoadRoom(loadIdRef.current).catch(() => null);
    });

    trackingHub.onClose(() => {
      if (mounted) setConnectionState('disconnected');
    });

    // ── Connect and join room ───────────────────────────────
    const init = async () => {
      try {
        await trackingHub.connect();
        await trackingHub.joinLoadRoom(loadIdRef.current);
        if (mounted) setConnectionState('connected');
      } catch {
        if (mounted) setConnectionState('disconnected');
      }
    };

    void init();

    // ── Cleanup ─────────────────────────────────────────────
    return () => {
      mounted = false;
      trackingHub.offLocationUpdate();
      trackingHub.offStatusChange();
      trackingHub.leaveLoadRoom(loadIdRef.current).catch(() => null);
      trackingHub.disconnect().catch(() => null);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadId]);

  return { driverLocation, statusUpdates, connectionState, lastUpdated };
}
