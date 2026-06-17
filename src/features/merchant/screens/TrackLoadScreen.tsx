/**
 * TrackLoadScreen — Phase 6
 *
 * Full-screen map tracking via SignalR (replaces 10-second polling).
 * Shows real-time driver position, route polyline and a bottom sheet
 * with load/driver info.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
  Platform,
  Dimensions,
} from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE, Region } from 'react-native-maps';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '@theme';
import { merchantService } from '@api/merchantService';
import { LoadDetail } from '@api/types';
import { MerchantStackParamList } from '@navigation/types';
import { useLoadTracking, ConnectionState } from '@hooks/useLoadTracking';

type Props = NativeStackScreenProps<MerchantStackParamList, 'TrackLoad'>;

const { height: SCREEN_H } = Dimensions.get('window');

// ─── Connection pill ──────────────────────────────────────────

const ConnectionPill: React.FC<{ state: ConnectionState }> = ({ state }) => {
  const cfg: Record<ConnectionState, { color: string; label: string }> = {
    connected:    { color: Colors.success,          label: 'Live' },
    connecting:   { color: Colors.warning ?? '#F59E0B', label: 'Connecting…' },
    reconnecting: { color: Colors.warning ?? '#F59E0B', label: 'Reconnecting…' },
    disconnected: { color: Colors.error,            label: 'Offline' },
  };
  const { color, label } = cfg[state];
  return (
    <View style={[styles.pill, { borderColor: color + '55', backgroundColor: color + '22' }]}>
      <View style={[styles.pillDot, { backgroundColor: color }]} />
      <Text style={[styles.pillText, { color }]}>{label}</Text>
    </View>
  );
};

// ─── Truck marker ─────────────────────────────────────────────

const TruckMarkerView: React.FC = () => (
  <View style={styles.truckMarker}>
    <Text style={styles.truckEmoji}>🚛</Text>
  </View>
);

// ─── Main Screen ─────────────────────────────────────────────

export const TrackLoadScreen: React.FC<Props> = ({ navigation, route }) => {
  const { loadId, trackingCode } = route.params;
  const mapRef = useRef<MapView>(null);

  const [load, setLoad]           = useState<LoadDetail | null>(null);
  const [loadingLoad, setLoadingLoad] = useState(true);

  const { driverLocation, statusUpdates, connectionState, lastUpdated } =
    useLoadTracking(loadId);

  // Load static data on mount
  const fetchLoad = useCallback(async () => {
    try {
      const { data } = await merchantService.getTrackingData(loadId);
      setLoad(data);
    } catch {
      // non-fatal — map still works with SignalR data
    } finally {
      setLoadingLoad(false);
    }
  }, [loadId]);

  useEffect(() => { void fetchLoad(); }, [fetchLoad]);

  // Fit map when we have all 3 points
  useEffect(() => {
    if (!mapRef.current || !load || !driverLocation) return;
    const coords = [
      { latitude: load.pickupLatitude,     longitude: load.pickupLongitude },
      { latitude: load.deliveryLatitude,   longitude: load.deliveryLongitude },
      { latitude: driverLocation.latitude, longitude: driverLocation.longitude },
    ];
    mapRef.current.fitToCoordinates(coords, {
      edgePadding: { top: 80, right: 40, bottom: SCREEN_H * 0.38, left: 40 },
      animated: true,
    });
  }, [driverLocation, load]);

  // Latest status from SignalR (or fall back to load.status)
  const latestStatus = statusUpdates[0]?.status ?? load?.status ?? '—';

  // Phone call helper
  const callDriver = () => {
    const phone = load?.driver?.phoneNumber;
    if (phone) Linking.openURL(`tel:${phone}`).catch(() => null);
  };

  // Initial region (Kenya default)
  const initialRegion: Region = {
    latitude:      load?.pickupLatitude  ?? -1.286389,
    longitude:     load?.pickupLongitude ?? 36.817223,
    latitudeDelta:  0.5,
    longitudeDelta: 0.5,
  };

  if (loadingLoad) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Loading map…</Text>
      </View>
    );
  }

  // Polyline coords: pickup → driver → delivery
  const polylineCoords: { latitude: number; longitude: number }[] = [];
  if (load) {
    polylineCoords.push({ latitude: load.pickupLatitude, longitude: load.pickupLongitude });
  }
  if (driverLocation) {
    polylineCoords.push({ latitude: driverLocation.latitude, longitude: driverLocation.longitude });
  }
  if (load) {
    polylineCoords.push({ latitude: load.deliveryLatitude, longitude: load.deliveryLongitude });
  }

  return (
    <View style={styles.container}>
      {/* ── Map ─────────────────────────────────────────────── */}
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_GOOGLE}
        mapType="hybrid"
        initialRegion={initialRegion}
        showsUserLocation={false}
        showsCompass
        showsScale
      >
        {/* Pickup marker — green */}
        {load && (
          <Marker
            coordinate={{ latitude: load.pickupLatitude, longitude: load.pickupLongitude }}
            title="Pickup"
            description={load.pickupAddress}
            pinColor="green"
          />
        )}

        {/* Delivery marker — red */}
        {load && (
          <Marker
            coordinate={{ latitude: load.deliveryLatitude, longitude: load.deliveryLongitude }}
            title="Delivery"
            description={load.deliveryAddress}
            pinColor="red"
          />
        )}

        {/* Driver truck marker */}
        {driverLocation && (
          <Marker
            coordinate={{ latitude: driverLocation.latitude, longitude: driverLocation.longitude }}
            title={load?.driver?.fullName ?? 'Driver'}
            description={`${(driverLocation.speedKmh ?? 0).toFixed(0)} km/h`}
            anchor={{ x: 0.5, y: 0.5 }}
          >
            <TruckMarkerView />
          </Marker>
        )}

        {/* Route polyline */}
        {polylineCoords.length >= 2 && (
          <Polyline
            coordinates={polylineCoords}
            strokeColor={Colors.primary}
            strokeWidth={3}
            lineDashPattern={[1]}
          />
        )}
      </MapView>

      {/* ── Top bar (floating over map) ───────────────────── */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtnCircle} activeOpacity={0.8}>
          <Text style={styles.backBtnText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.topBarTitle} numberOfLines={1}>#{trackingCode}</Text>
        <ConnectionPill state={connectionState} />
      </View>

      {/* ── Disconnected banner ───────────────────────────── */}
      {connectionState === 'disconnected' && (
        <TouchableOpacity
          style={styles.disconnectedBanner}
          onPress={() => { void fetchLoad(); }}
          activeOpacity={0.85}
        >
          <Text style={styles.disconnectedText}>
            ⚠️  Live tracking disconnected — tap to reconnect
          </Text>
        </TouchableOpacity>
      )}

      {/* ── Bottom sheet ──────────────────────────────────── */}
      <View style={styles.sheet}>
        {/* Status + last updated */}
        <View style={styles.sheetRow}>
          <View style={[styles.statusBadge, { backgroundColor: Colors.primary + '22' }]}>
            <Text style={[styles.statusText, { color: Colors.primary }]}>{latestStatus}</Text>
          </View>
          {lastUpdated && (
            <Text style={styles.updatedText}>
              Updated {lastUpdated.toLocaleTimeString()}
            </Text>
          )}
        </View>

        <View style={styles.divider} />

        {/* Driver row */}
        {load?.driver ? (
          <View style={styles.driverRow}>
            <View style={styles.driverAvatar}>
              <Text style={styles.driverAvatarText}>
                {(load.driver.fullName ?? '?')[0].toUpperCase()}
              </Text>
            </View>
            <View style={styles.driverInfo}>
              <Text style={styles.driverName}>{load.driver.fullName}</Text>
              <Text style={styles.driverSub}>
                {load.driver.truck?.plateNumber ?? 'Plate N/A'} ·{' '}
                {load.driver.truck?.make ?? ''} {load.driver.truck?.model ?? ''}
              </Text>
            </View>
            <TouchableOpacity style={styles.callBtn} onPress={callDriver} activeOpacity={0.8}>
              <Text style={styles.callBtnText}>📞</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <Text style={styles.noDriverText}>Driver not yet assigned</Text>
        )}

        <View style={styles.divider} />

        {/* Route summary */}
        {load && (
          <View style={styles.routeRow}>
            <View style={styles.routePoint}>
              <View style={[styles.routeDot, { backgroundColor: Colors.success }]} />
              <Text style={styles.routeCity} numberOfLines={1}>{load.pickupCity}</Text>
            </View>
            <Text style={styles.routeArrow}>→</Text>
            <View style={styles.routePoint}>
              <View style={[styles.routeDot, { backgroundColor: Colors.error }]} />
              <Text style={styles.routeCity} numberOfLines={1}>{load.deliveryCity}</Text>
            </View>
            {driverLocation && (
              <Text style={styles.speedText}>
                {(driverLocation.speedKmh ?? 0).toFixed(0)} km/h
              </Text>
            )}
          </View>
        )}
      </View>
    </View>
  );
};

// ─── Styles ─────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },

  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
    gap: Spacing.md,
  },
  loadingText: { ...Typography.bodyMedium, color: Colors.textSecondary },

  map: { flex: 1 },

  topBar: {
    position: 'absolute',
    top: Platform.OS === 'android' ? 12 : 50,
    left: Spacing.base,
    right: Spacing.base,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
    ...Shadows.card,
  },
  backBtnCircle: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.background,
  },
  backBtnText: { fontSize: 18, color: Colors.textPrimary },
  topBarTitle: {
    ...Typography.labelMedium,
    color: Colors.textPrimary,
    flex: 1,
    fontWeight: '700',
    letterSpacing: 1,
  },

  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  pillDot: { width: 7, height: 7, borderRadius: 4 },
  pillText: { ...Typography.caption, fontWeight: '700', fontSize: 10 },

  disconnectedBanner: {
    position: 'absolute',
    top: Platform.OS === 'android' ? 72 : 110,
    left: Spacing.base,
    right: Spacing.base,
    backgroundColor: Colors.error + 'EE',
    borderRadius: BorderRadius.md,
    padding: Spacing.sm,
    alignItems: 'center',
  },
  disconnectedText: { ...Typography.bodySmall, color: Colors.white, fontWeight: '600' },

  truckMarker: {
    backgroundColor: Colors.primary,
    borderRadius: 22,
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadows.card,
  },
  truckEmoji: { fontSize: 22 },

  sheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.surface,
    borderTopLeftRadius: BorderRadius.lg,
    borderTopRightRadius: BorderRadius.lg,
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.md,
    paddingBottom: Platform.OS === 'ios' ? 34 : Spacing.base,
    ...Shadows.card,
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  statusBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 5,
    borderRadius: BorderRadius.full,
  },
  statusText: { ...Typography.labelSmall, fontWeight: '700' },
  updatedText: { ...Typography.caption, color: Colors.textMuted },
  divider: { height: 1, backgroundColor: Colors.borderLight, marginVertical: Spacing.sm },

  driverRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  driverAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  driverAvatarText: { ...Typography.labelLarge, color: Colors.white, fontWeight: '700' },
  driverInfo: { flex: 1 },
  driverName: { ...Typography.labelMedium, color: Colors.textPrimary, fontWeight: '700' },
  driverSub: { ...Typography.caption, color: Colors.textMuted, marginTop: 2 },
  callBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.successLight ?? Colors.success + '22',
    justifyContent: 'center',
    alignItems: 'center',
  },
  callBtnText: { fontSize: 22 },
  noDriverText: {
    ...Typography.bodyMedium,
    color: Colors.textMuted,
    textAlign: 'center',
    paddingVertical: Spacing.sm,
  },

  routeRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  routePoint: { flexDirection: 'row', alignItems: 'center', gap: 5, flex: 1 },
  routeDot: { width: 10, height: 10, borderRadius: 5, flexShrink: 0 },
  routeCity: {
    ...Typography.bodySmall,
    color: Colors.textPrimary,
    fontWeight: '600',
    flex: 1,
  },
  routeArrow: { ...Typography.bodySmall, color: Colors.textMuted },
  speedText: { ...Typography.caption, color: Colors.primary, fontWeight: '700' },
});
