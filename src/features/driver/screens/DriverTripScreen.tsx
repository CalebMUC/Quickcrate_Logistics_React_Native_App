/**
 * DriverTripScreen — Phase 6+
 *
 * Full-screen map showing:
 *   🟢 Pickup marker
 *   🔴 Dropoff marker
 *   🚛 Driver's live GPS position
 *
 * Also:
 *   • locationService runs in background every 10 s → POST /driver/location
 *   • SignalR useLoadTracking for real-time status updates
 *   • Trip action buttons (Start Trip, Confirm Delivery)
 *
 * NOTE on coordinates:
 *   The current ActiveTrip DTO lacks pickupLatitude/deliveryLatitude.
 *   Until the backend includes coordinate fields, this screen uses
 *   CITY_COORDS as approximate pin positions. Once the backend sends
 *   real coords, replace `pickupCoords` / `dropoffCoords` resolution below.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import MapView, {
  Callout,
  Marker,
  Polyline,
  PROVIDER_GOOGLE,
  Region,
} from 'react-native-maps';
import Geolocation, {
  GeolocationResponse,
} from '@react-native-community/geolocation';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '@theme';
import { driverService } from '@api/driverService';
import { ActiveTrip, LoadStatus } from '@api/types';
import { DriverStackParamList } from '@navigation/types';
import { locationService } from '@services/locationService';
import { useLoadTracking, ConnectionState } from '@hooks/useLoadTracking';

// ─── Types ────────────────────────────────────────────────────

type Props = NativeStackScreenProps<DriverStackParamList, 'ActiveTrip'>;

interface LatLng { latitude: number; longitude: number }

// ─── City coordinate fallback (approx centres) ───────────────

const CITY_COORDS: Record<string, LatLng> = {
  Nairobi:  { latitude: -1.2921, longitude: 36.8219 },
  Mombasa:  { latitude: -4.0435, longitude: 39.6682 },
  Kisumu:   { latitude: -0.0917, longitude: 34.7679 },
  Nakuru:   { latitude: -0.3031, longitude: 36.0800 },
  Eldoret:  { latitude:  0.5143, longitude: 35.2698 },
  Thika:    { latitude: -1.0332, longitude: 37.0693 },
  Malindi:  { latitude: -3.2175, longitude: 40.1169 },
  Kitale:   { latitude:  1.0154, longitude: 35.0062 },
  Garissa:  { latitude: -0.4532, longitude: 39.6401 },
  Machakos: { latitude: -1.5177, longitude: 37.2634 },
};

const DEFAULT_COORD: LatLng = { latitude: -1.2921, longitude: 36.8219 }; // Nairobi

function cityCoord(city: string | undefined): LatLng {
  if (!city) return DEFAULT_COORD;
  if (CITY_COORDS[city]) return CITY_COORDS[city];
  // Handle "Mombasa, Kenya" style strings — try each comma-separated token
  for (const token of city.split(',')) {
    const t = token.trim();
    if (CITY_COORDS[t]) return CITY_COORDS[t];
  }
  return DEFAULT_COORD;
}

function midpoint(a: LatLng, b: LatLng): LatLng {
  return {
    latitude:  (a.latitude  + b.latitude)  / 2,
    longitude: (a.longitude + b.longitude) / 2,
  };
}

// ─── Connection Pill ──────────────────────────────────────────

const ConnectionPill: React.FC<{ state: ConnectionState }> = ({ state }) => {
  const cfg: Record<ConnectionState, { color: string; label: string }> = {
    connected:    { color: Colors.success,              label: 'Live' },
    connecting:   { color: Colors.warning ?? '#F59E0B', label: 'Connecting…' },
    reconnecting: { color: Colors.warning ?? '#F59E0B', label: 'Reconnecting…' },
    disconnected: { color: Colors.error,                label: 'Offline' },
  };
  const { color, label } = cfg[state];
  return (
    <View style={[pillStyles.pill, { backgroundColor: color + '22' }]}>
      <View style={[pillStyles.dot, { backgroundColor: color }]} />
      <Text style={[pillStyles.label, { color }]}>{label}</Text>
    </View>
  );
};
const pillStyles = StyleSheet.create({
  pill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  dot:  { width: 7, height: 7, borderRadius: 4 },
  label: { ...Typography.caption, fontWeight: '700', fontSize: 11 },
});

// ─── Status colour map ────────────────────────────────────────

const STATUS_COLOR: Record<string, string> = {
  Matched:   '#F59E0B',
  Confirmed: '#3B82F6',
  InTransit: '#0D47A1',
  Delivered: '#10B981',
  Completed: '#059669',
  Cancelled: '#EF4444',
};

// ─── Main Screen ──────────────────────────────────────────────

export const DriverTripScreen: React.FC<Props> = ({ navigation, route }) => {
  const { loadId } = route.params;

  const [trip, setTrip]           = useState<ActiveTrip | null>(null);
  const [loading, setLoading]     = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [driverPos, setDriverPos] = useState<LatLng | null>(null);

  const mapRef = useRef<MapView>(null);

  // Real-time status via SignalR
  const { statusUpdates, connectionState } = useLoadTracking(loadId);

  // ── Fetch trip data ──────────────────────────────────────────
  const fetchTrip = useCallback(async () => {
    try {
      const { data } = await driverService.getActiveTrips();
      const list: ActiveTrip[] = (data as any)?.trips ?? (Array.isArray(data) ? data : []);
      setTrip(list.find(t => (t.id ?? t.loadId) === loadId) ?? null);
    } catch {
      Alert.alert('Error', 'Could not load trip details.');
    } finally {
      setLoading(false);
    }
  }, [loadId]);

  // ── Sync status changes from SignalR ─────────────────────────
  useEffect(() => {
    if (statusUpdates.length > 0) fetchTrip();
  }, [statusUpdates, fetchTrip]);

  // ── Start/stop GPS broadcasting ───────────────────────────────
  useEffect(() => {
    fetchTrip();
    locationService.start(loadId);

    // Also watch position locally to update the map marker
    const watchId = Geolocation.watchPosition(
      (pos: GeolocationResponse) => {
        setDriverPos({
          latitude:  pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
      },
      () => {},
      { enableHighAccuracy: true, distanceFilter: 15 },
    );

    return () => {
      locationService.stop();
      Geolocation.clearWatch(watchId);
    };
  }, [fetchTrip]);

  // ── Status action ────────────────────────────────────────────
  const updateStatus = (newStatus: LoadStatus, msg: string) => {
    Alert.alert('Confirm', msg, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Confirm',
        onPress: async () => {
          setActionLoading(true);
          try {
            await driverService.updateTripStatus(loadId, newStatus);
            await fetchTrip();
          } catch (err: any) {
            Alert.alert('Error', err?.response?.data?.message ?? 'Update failed.');
          } finally {
            setActionLoading(false);
          }
        },
      },
    ]);
  };

  // ── Loading ──────────────────────────────────────────────────
  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (!trip) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.centered}>
          <Text style={styles.notFound}>Trip not found</Text>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.backBtnText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // ── Resolve marker positions ─────────────────────────────────
  // Replace these with actual coords once backend DTO includes them:
  //   trip.pickupLatitude / trip.pickupLongitude
  //   trip.deliveryLatitude / trip.deliveryLongitude
  // pickupCity / deliveryCity may be undefined — fall back to the always-present location field
  const pickupCoord  = cityCoord(trip.pickupCity ?? trip.pickupLocation);
  const dropoffCoord = cityCoord(trip.deliveryCity ?? trip.deliveryLocation);
  const mapCenter    = driverPos ?? midpoint(pickupCoord, dropoffCoord);

  const latSpan = Math.abs(pickupCoord.latitude - dropoffCoord.latitude);
  const lngSpan = Math.abs(pickupCoord.longitude - dropoffCoord.longitude);

  const initialRegion: Region = {
    ...mapCenter,
    latitudeDelta:  Math.max(latSpan * 1.6, 0.05),
    longitudeDelta: Math.max(lngSpan * 1.6, 0.05),
  };

  const statusColor = STATUS_COLOR[trip.status] ?? Colors.textMuted;
  const inTransit   = trip.status === 'InTransit';
  const isConfirmed = trip.status === 'Confirmed';
  const delivered   = trip.status === 'Delivered';
  const isTerminal  = ['Completed', 'Cancelled', 'Disputed'].includes(trip.status);

  return (
    <View style={styles.container}>
      {/* ── Full-screen map ──────────────────────────────────── */}
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_GOOGLE}
        initialRegion={initialRegion}
        showsUserLocation={false}
        showsMyLocationButton={false}
      >
        {/* Route polyline — pickup → dropoff */}
        <Polyline
          coordinates={[pickupCoord, dropoffCoord]}
          strokeColor="#1A1A2E"
          strokeWidth={5}
          lineDashPattern={undefined}
          lineCap="round"
          lineJoin="round"
        />

        {/* Pickup marker */}
        <Marker coordinate={pickupCoord} anchor={{ x: 0.5, y: 0.5 }}>
          <View style={markerStyles.pickupOuter}>
            <View style={markerStyles.pickupInner} />
          </View>
          <Callout tooltip>
            <View style={calloutStyles.bubble}>
              <View style={[calloutStyles.badge, { backgroundColor: '#16A34A' }]}>
                <Text style={calloutStyles.badgeText}>PICKUP</Text>
              </View>
              <Text style={calloutStyles.address}>
                {trip.pickupAddress ?? trip.pickupLocation}
              </Text>
              <Text style={calloutStyles.city}>
                {trip.pickupCity ?? trip.pickupLocation}
              </Text>
            </View>
            <View style={calloutStyles.arrowWrapper}>
              <View style={[calloutStyles.arrow, { borderTopColor: '#fff' }]} />
            </View>
          </Callout>
        </Marker>

        {/* Dropoff marker */}
        <Marker coordinate={dropoffCoord} anchor={{ x: 0.5, y: 1 }}>
          <View style={markerStyles.dropoffPin}>
            <View style={markerStyles.dropoffHead} />
            <View style={markerStyles.dropoffTail} />
          </View>
          <Callout tooltip>
            <View style={calloutStyles.bubble}>
              <View style={[calloutStyles.badge, { backgroundColor: '#EF4444' }]}>
                <Text style={calloutStyles.badgeText}>DROPOFF</Text>
              </View>
              <Text style={calloutStyles.address}>
                {trip.deliveryAddress ?? trip.deliveryLocation}
              </Text>
              <Text style={calloutStyles.city}>
                {trip.deliveryCity ?? trip.deliveryLocation}
              </Text>
            </View>
            <View style={calloutStyles.arrowWrapper}>
              <View style={[calloutStyles.arrow, { borderTopColor: '#fff' }]} />
            </View>
          </Callout>
        </Marker>

        {/* Driver live position */}
        {driverPos && (
          <Marker coordinate={driverPos} title="You" description="Your current position" anchor={{ x: 0.5, y: 0.5 }}>
            <View style={markerStyles.truckOuter}>
              <Text style={markerStyles.truckEmoji}>🚛</Text>
            </View>
          </Marker>
        )}
      </MapView>

      {/* ── Top overlay: back + connection pill ──────────────── */}
      <SafeAreaView style={styles.topOverlay} pointerEvents="box-none">
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.topBackBtn} onPress={() => navigation.goBack()} activeOpacity={0.8}>
            <Text style={styles.topBackText}>← Back</Text>
          </TouchableOpacity>
          <ConnectionPill state={connectionState} />
        </View>
      </SafeAreaView>

      {/* ── Bottom sheet ─────────────────────────────────────── */}
      <View style={styles.sheet}>
        <ScrollView showsVerticalScrollIndicator={false}>
          {/* Status badge */}
          <View style={styles.sheetHeader}>
            <View style={[styles.statusBadge, { backgroundColor: statusColor + '22' }]}>
              <Text style={[styles.statusText, { color: statusColor }]}>{trip.status}</Text>
            </View>
            <Text style={styles.trackingCode}>#{trip.trackingCode}</Text>
          </View>

          {/* Route */}
          <Text style={styles.routeLine}>
            📦 {trip.pickupCity} → {trip.deliveryCity}
          </Text>

          {/* Action buttons */}
          {!isTerminal && (
            <View style={styles.actionsRow}>
              {isConfirmed && (
                <TouchableOpacity
                  style={[styles.actionBtn, { backgroundColor: Colors.primary }]}
                  onPress={() => updateStatus('InTransit', 'Mark trip as started?')}
                  disabled={actionLoading}
                  activeOpacity={0.85}
                >
                  {actionLoading
                    ? <ActivityIndicator color={Colors.white} />
                    : <Text style={styles.actionBtnText}>🚛  Start Trip</Text>
                  }
                </TouchableOpacity>
              )}
              {inTransit && (
                <TouchableOpacity
                  style={[styles.actionBtn, { backgroundColor: Colors.success }]}
                  onPress={() => updateStatus('Delivered', 'Confirm delivery?')}
                  disabled={actionLoading}
                  activeOpacity={0.85}
                >
                  {actionLoading
                    ? <ActivityIndicator color={Colors.white} />
                    : <Text style={styles.actionBtnText}>✅  Confirm Delivery</Text>
                  }
                </TouchableOpacity>
              )}
              {delivered && (
                <View style={styles.waitBanner}>
                  <Text style={styles.waitText}>⏳ Awaiting merchant confirmation…</Text>
                </View>
              )}
            </View>
          )}

          {/* Info rows */}
          <View style={styles.infoCard}>
            {[
              ['Cargo',     trip.cargoDescription ?? '—'],
              ['Distance',  trip.distanceKm != null ? `${trip.distanceKm} km` : '—'],
              ['Agreed',    trip.agreeAmountKES != null ? `KES ${trip.agreeAmountKES.toLocaleString()}` : '—'],
              ['Merchant',  trip.merchantName ?? '—'],
              ['Phone',     trip.merchantPhone ?? '—'],
            ].map(([label, value]) => (
              <View key={label} style={styles.infoRow}>
                <Text style={styles.infoLabel}>{label}</Text>
                <Text style={styles.infoValue}>{value}</Text>
              </View>
            ))}
          </View>

          {/* GPS status */}
          <View style={styles.gpsBar}>
            <Text style={styles.gpsText}>
              {driverPos
                ? `📡 Broadcasting GPS every 10 s`
                : '📡 Acquiring GPS signal…'}
            </Text>
          </View>
        </ScrollView>
      </View>
    </View>
  );
};

// ─── Styles ───────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: Spacing.base },

  map: { ...StyleSheet.absoluteFillObject },

  topOverlay: { position: 'absolute', top: 0, left: 0, right: 0 },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  topBackBtn: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    ...Shadows.card,
  },
  topBackText: { ...Typography.labelMedium, color: Colors.textPrimary },

  sheet: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    backgroundColor: Colors.surface,
    borderTopLeftRadius: BorderRadius.xl ?? 20,
    borderTopRightRadius: BorderRadius.xl ?? 20,
    paddingTop: Spacing.base,
    paddingHorizontal: Spacing.base,
    paddingBottom: 32,
    maxHeight: '48%',
    ...Shadows.card,
  },

  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.sm },
  statusBadge: { borderRadius: BorderRadius.full, paddingHorizontal: Spacing.md, paddingVertical: 4 },
  statusText: { ...Typography.labelMedium, fontWeight: '700' },
  trackingCode: { ...Typography.labelSmall, color: Colors.textSecondary },

  routeLine: { ...Typography.bodyMedium, color: Colors.textPrimary, fontWeight: '600', marginBottom: Spacing.md },

  actionsRow: { gap: Spacing.sm, marginBottom: Spacing.md },
  actionBtn: { height: 50, borderRadius: BorderRadius.md, justifyContent: 'center', alignItems: 'center', ...Shadows.button },
  actionBtnText: { ...Typography.labelLarge, color: Colors.white, fontWeight: '700' },
  waitBanner: { backgroundColor: Colors.warning + '22', borderRadius: BorderRadius.md, padding: Spacing.md, alignItems: 'center' },
  waitText: { ...Typography.bodySmall, color: Colors.warning, fontWeight: '600' },

  infoCard: { backgroundColor: Colors.background, borderRadius: BorderRadius.md, padding: Spacing.md, marginBottom: Spacing.sm },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5 },
  infoLabel: { ...Typography.bodySmall, color: Colors.textMuted, flex: 0.4 },
  infoValue: { ...Typography.bodySmall, color: Colors.textPrimary, flex: 0.6, textAlign: 'right', fontWeight: '500' },

  gpsBar: { alignItems: 'center', paddingVertical: Spacing.sm },
  gpsText: { ...Typography.caption, color: Colors.textSecondary },

  notFound: { ...Typography.h2, color: Colors.textPrimary, marginBottom: Spacing.base },
  backBtn: { backgroundColor: Colors.primary, borderRadius: BorderRadius.md, paddingVertical: Spacing.md, paddingHorizontal: Spacing.xl },
  backBtnText: { ...Typography.labelMedium, color: Colors.white },
});

const calloutStyles = StyleSheet.create({
  bubble: {
    backgroundColor: '#fff',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minWidth: 200,
    maxWidth: 260,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginBottom: 6,
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  address: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 3,
    lineHeight: 18,
  },
  city: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '400',
  },
  arrowWrapper: {
    alignItems: 'center',
  },
  arrow: {
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderTopWidth: 10,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
});

const markerStyles = StyleSheet.create({
  // Green pulsing circle — pickup
  pickupOuter: {
    width: 22, height: 22, borderRadius: 11,
    backgroundColor: '#22C55E44',
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 2, borderColor: '#16A34A',
  },
  pickupInner: {
    width: 10, height: 10, borderRadius: 5,
    backgroundColor: '#16A34A',
  },
  // Red teardrop pin — dropoff
  dropoffPin: { alignItems: 'center' },
  dropoffHead: {
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: '#EF4444',
    borderWidth: 3, borderColor: '#fff',
    shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 4, shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  dropoffTail: {
    width: 4, height: 10,
    backgroundColor: '#EF4444',
    borderBottomLeftRadius: 2, borderBottomRightRadius: 2,
    marginTop: -2,
  },
  // Truck marker
  truckOuter: {
    backgroundColor: '#ffffffee',
    borderRadius: 20,
    padding: 4,
    borderWidth: 2,
    borderColor: '#1A1A2E',
    shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 4, shadowOffset: { width: 0, height: 2 },
    elevation: 5,
  },
  truckEmoji: { fontSize: 20 },
});
