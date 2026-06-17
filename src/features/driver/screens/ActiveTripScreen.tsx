/**
 * ActiveTripScreen — Phase 6
 *
 * Replaces polling with:
 *   - SignalR (useLoadTracking) for real-time status updates
 *   - GPS watchPosition → driverService.updateLoadLocation() every 4 s
 *   - Small MapView at the top showing the driver's live position
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Platform,
} from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import Geolocation, { GeolocationResponse } from '@react-native-community/geolocation';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '@theme';
import { driverService } from '@api/driverService';
import { ActiveTrip, LoadStatus } from '@api/types';
import { DriverStackParamList } from '@navigation/types';
import { useLoadTracking, ConnectionState } from '@hooks/useLoadTracking';
import { requestLocationPermission } from '@utils/locationPermission';

type Props = NativeStackScreenProps<DriverStackParamList, 'ActiveTrip'>;

const STATUS_COLOR: Record<string, string> = {
  Matched:   '#F59E0B',
  Confirmed: '#3B82F6',
  InTransit: '#0D47A1',
  Delivered: '#10B981',
  Completed: '#059669',
  Cancelled: '#EF4444',
};

// ─── Connection pill ─────────────────────────────────────────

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

// ─── Section Card ─────────────────────────────────────────────

const SectionCard: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <View style={styles.sectionCard}>
    <Text style={styles.sectionTitle}>{title}</Text>
    {children}
  </View>
);

const InfoRow: React.FC<{ label: string; value: string; accent?: boolean }> = ({ label, value, accent }) => (
  <View style={styles.infoRow}>
    <Text style={styles.infoLabel}>{label}</Text>
    <Text style={[styles.infoValue, accent && { color: Colors.primary, fontWeight: '700' }]}>{value}</Text>
  </View>
);

// ─── Main Screen ─────────────────────────────────────────────

export const ActiveTripScreen: React.FC<Props> = ({ navigation, route }) => {
  const { loadId } = route.params;

  const [trip, setTrip]             = useState<ActiveTrip | null>(null);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [gpsCoords, setGpsCoords]   = useState<{ latitude: number; longitude: number } | null>(null);

  const watchRef = useRef<number | null>(null);

  const { statusUpdates, connectionState } = useLoadTracking(loadId);

  // ── Fetch trip data ────────────────────────────────────────
  // helper: extract trailing city from "Street, City" format
  const cityFrom = (loc: string) => loc.split(',').pop()?.trim() ?? loc;

  const fetchTrip = useCallback(async () => {
    try {
      const { data } = await driverService.getActiveTrips();
      const list: ActiveTrip[] = (data as any)?.trips ?? (Array.isArray(data) ? data : []);
      const found = list.find(t => (t.id ?? t.loadId) === loadId) ?? null;
      setTrip(found);
    } catch {
      Alert.alert('Error', 'Could not load trip details.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [loadId]);

  useEffect(() => { void fetchTrip(); }, [fetchTrip]);
  const onRefresh = () => { setRefreshing(true); void fetchTrip(); };

  // ── GPS watch + location broadcast ────────────────────────
  useEffect(() => {
    let active = true;

    const startWatch = async () => {
      const granted = await requestLocationPermission();
      if (!granted || !active) return;

      watchRef.current = Geolocation.watchPosition(
        (pos: GeolocationResponse) => {
          if (!active) return;
          const { latitude, longitude, speed } = pos.coords;
          setGpsCoords({ latitude, longitude });
          // Broadcast to server
          void driverService.updateLoadLocation(loadId, {
            latitude,
            longitude,
            heading: 0,
            speedKmh: (speed ?? 0) * 3.6, // m/s → km/h
          }).catch(() => null);
        },
        () => null, // silently ignore errors
        {
          enableHighAccuracy: true,
          distanceFilter: 10,
          interval: 4000,
          fastestInterval: 4000,
        },
      );
    };

    void startWatch();

    return () => {
      active = false;
      if (watchRef.current !== null) {
        Geolocation.clearWatch(watchRef.current);
        watchRef.current = null;
      }
    };
  }, [loadId]);

  // Reflect live status changes from SignalR
  useEffect(() => {
    if (statusUpdates.length > 0) {
      void fetchTrip();
    }
  }, [statusUpdates, fetchTrip]);

  // ── Status actions ────────────────────────────────────────
  const updateStatus = async (newStatus: LoadStatus, confirmMsg: string) => {
    Alert.alert('Confirm', confirmMsg, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Confirm',
        onPress: async () => {
          setActionLoading(true);
          try {
            await driverService.updateTripStatus(loadId, newStatus);
            await fetchTrip();
          } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Status update failed.';
            Alert.alert('Error', msg);
          } finally {
            setActionLoading(false);
          }
        },
      },
    ]);
  };

  const handleUploadProof = () => navigation.navigate('UploadProof', { loadId });

  // ── Loading state ─────────────────────────────────────────
  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.topBar}>
          <TouchableOpacity onPress={() => navigation.goBack()}><Text style={styles.backBtn}>← Back</Text></TouchableOpacity>
          <Text style={styles.topBarTitle}>Active Trip</Text>
          <View style={{ width: 80 }} />
        </View>
        <View style={styles.centered}><ActivityIndicator size="large" color={Colors.primary} /></View>
      </SafeAreaView>
    );
  }

  if (!trip) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.topBar}>
          <TouchableOpacity onPress={() => navigation.goBack()}><Text style={styles.backBtn}>← Back</Text></TouchableOpacity>
          <Text style={styles.topBarTitle}>Active Trip</Text>
          <View style={{ width: 80 }} />
        </View>
        <View style={styles.centered}>
          <Text style={styles.notFoundIcon}>🔍</Text>
          <Text style={styles.notFoundText}>Trip not found</Text>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.goBackBtn}>
            <Text style={styles.goBackBtnText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const color      = STATUS_COLOR[trip.status] ?? Colors.textMuted;
  const canStart   = trip.status === 'Confirmed';
  const inTransit  = trip.status === 'InTransit';
  const delivered  = trip.status === 'Delivered';
  const isTerminal = ['Completed', 'Cancelled', 'Disputed'].includes(trip.status);

  const mapCoord = gpsCoords ?? null;

  return (
    <SafeAreaView style={styles.safe}>
      {/* Top bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backBtn}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Active Trip</Text>
        <ConnectionPill state={connectionState} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Mini Map ─────────────────────────────────────── */}
        <View style={styles.mapContainer}>
          {mapCoord ? (
            <MapView
              style={styles.miniMap}
              provider={PROVIDER_GOOGLE}
              region={{
                latitude: mapCoord.latitude,
                longitude: mapCoord.longitude,
                latitudeDelta: 0.01,
                longitudeDelta: 0.01,
              }}
              scrollEnabled={false}
              zoomEnabled={false}
              pitchEnabled={false}
              rotateEnabled={false}
            >
              <Marker coordinate={mapCoord} anchor={{ x: 0.5, y: 0.5 }}>
                <View style={styles.driverDot}>
                  <Text style={{ fontSize: 18 }}>🚛</Text>
                </View>
              </Marker>
            </MapView>
          ) : (
            <View style={[styles.miniMap, styles.mapPlaceholder]}>
              <ActivityIndicator color={Colors.primary} />
              <Text style={styles.mapPlaceholderText}>Acquiring GPS…</Text>
            </View>
          )}
        </View>

        {/* Status hero */}
        <View style={[styles.statusHero, { borderBottomColor: color }]}>
          <View style={[styles.statusBadgeLarge, { backgroundColor: color + '22' }]}>
            <Text style={[styles.statusBadgeText, { color }]}>{trip.status}</Text>
          </View>
          <Text style={styles.trackingCode}>{trip.trackingCode}</Text>
          <Text style={styles.titleText}>{trip.title}</Text>
          <Text style={styles.routeText}>{cityFrom(trip.pickupLocation)} → {cityFrom(trip.deliveryLocation)}</Text>
          <Text style={styles.amountText}>KES {trip.offerAmountKES.toLocaleString()}</Text>
        </View>

        {/* ── Action Buttons ───────────────────────────────── */}
        {!isTerminal && (
          <View style={styles.actionsRow}>
            {canStart && (
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: Colors.primary }]}
                onPress={() => updateStatus('InTransit', 'Mark this trip as started (InTransit)?')}
                disabled={actionLoading}
                activeOpacity={0.85}
              >
                {actionLoading
                  ? <ActivityIndicator color={Colors.white} size="small" />
                  : <Text style={styles.actionBtnText}>🚛  Start Trip</Text>}
              </TouchableOpacity>
            )}
            {inTransit && (
              <>
                <TouchableOpacity
                  style={[styles.actionBtn, { backgroundColor: Colors.success }]}
                  onPress={() => updateStatus('Delivered', 'Confirm you have delivered this load?')}
                  disabled={actionLoading}
                  activeOpacity={0.85}
                >
                  {actionLoading
                    ? <ActivityIndicator color={Colors.white} size="small" />
                    : <Text style={styles.actionBtnText}>✅  Confirm Delivery</Text>}
                </TouchableOpacity>
                <TouchableOpacity style={styles.secondaryBtn} onPress={handleUploadProof} activeOpacity={0.75}>
                  <Text style={styles.secondaryBtnText}>📷  Upload Proof</Text>
                </TouchableOpacity>
              </>
            )}
            {delivered && (
              <View style={styles.waitingBanner}>
                <Text style={styles.waitingText}>⏳  Waiting for merchant to confirm receipt</Text>
              </View>
            )}
          </View>
        )}

        {/* Route details */}
        <SectionCard title="Route">
          <InfoRow label="Pickup"   value={trip.pickupLocation} />
          <InfoRow label="Delivery" value={trip.deliveryLocation} />
          <InfoRow label="Pickup Date" value={new Date(trip.pickupDate).toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })} />
          {trip.deliveryDeadline && (
            <InfoRow label="Deadline" value={new Date(trip.deliveryDeadline).toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })} />
          )}
        </SectionCard>

        {/* Truck */}
        {trip.truckPlateNumber && (
          <SectionCard title="Vehicle">
            <InfoRow label="Plate No." value={trip.truckPlateNumber} accent />
          </SectionCard>
        )}

        {/* Merchant */}
        <SectionCard title="Merchant">
          {trip.merchantName  && <InfoRow label="Name"  value={trip.merchantName} />}
          {trip.merchantPhone && <InfoRow label="Phone" value={trip.merchantPhone} accent />}
        </SectionCard>

        {/* Timeline */}
        <SectionCard title="Timeline">
          <InfoRow label="Matched"   value={new Date(trip.matchedAt).toLocaleString('en-GB')} />
          {trip.confirmedAt  && <InfoRow label="Confirmed" value={new Date(trip.confirmedAt).toLocaleString('en-GB')} />}
          {trip.inTransitAt  && <InfoRow label="Started"   value={new Date(trip.inTransitAt).toLocaleString('en-GB')} />}
          {trip.deliveredAt  && <InfoRow label="Delivered"  value={new Date(trip.deliveredAt).toLocaleString('en-GB')} />}
        </SectionCard>
      </ScrollView>
    </SafeAreaView>
  );
};

// ─── Styles ──────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: Spacing.xl },

  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    ...Shadows.xs,
  },
  backBtn: { ...Typography.bodyMedium, color: Colors.primary, fontWeight: '600', width: 60 },
  topBarTitle: { ...Typography.labelLarge, color: Colors.textPrimary, flex: 1, textAlign: 'center' },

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

  content: { paddingBottom: 40 },

  // Mini map
  mapContainer: {
    height: 220,
    overflow: 'hidden',
  },
  miniMap: { width: '100%', height: '100%' },
  mapPlaceholder: {
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  mapPlaceholderText: { ...Typography.caption, color: Colors.textMuted },
  driverDot: {
    backgroundColor: Colors.primary,
    borderRadius: 22,
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadows.xs,
  },

  statusHero: {
    backgroundColor: Colors.surface,
    alignItems: 'center',
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.base,
    borderBottomWidth: 3,
    marginBottom: Spacing.md,
  },
  statusBadgeLarge: { borderRadius: BorderRadius.full, paddingHorizontal: Spacing.base, paddingVertical: Spacing.xs, marginBottom: Spacing.sm },
  statusBadgeText: { ...Typography.labelLarge, fontWeight: '700' },
  trackingCode: { ...Typography.h2, color: Colors.textPrimary, marginBottom: 2 },
  titleText: { ...Typography.bodyMedium, color: Colors.textSecondary, marginBottom: 4, textAlign: 'center', paddingHorizontal: Spacing.base },
  routeText: { ...Typography.bodyMedium, color: Colors.textSecondary, marginBottom: 4 },
  amountText: { ...Typography.h2, color: Colors.success, fontWeight: '700' },

  actionsRow: { paddingHorizontal: Spacing.base, marginBottom: Spacing.md, gap: Spacing.sm },
  actionBtn: { height: 52, borderRadius: BorderRadius.md, justifyContent: 'center', alignItems: 'center', ...Shadows.button },
  actionBtnText: { ...Typography.labelLarge, color: Colors.white, fontWeight: '700' },
  secondaryBtn: { height: 48, borderRadius: BorderRadius.md, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.surface, borderWidth: 1.5, borderColor: Colors.border },
  secondaryBtnText: { ...Typography.labelMedium, color: Colors.textSecondary },
  waitingBanner: { backgroundColor: (Colors.warning ?? '#F59E0B') + '22', borderRadius: BorderRadius.md, padding: Spacing.md, alignItems: 'center' },
  waitingText: { ...Typography.bodyMedium, color: Colors.warning ?? '#F59E0B', fontWeight: '600', textAlign: 'center' },

  sectionCard: { backgroundColor: Colors.surface, marginHorizontal: Spacing.base, marginBottom: Spacing.sm, borderRadius: BorderRadius.lg, padding: Spacing.base, ...Shadows.xs },
  sectionTitle: { ...Typography.labelMedium, color: Colors.textMuted, fontWeight: '700', marginBottom: Spacing.sm, textTransform: 'uppercase', fontSize: 11, letterSpacing: 0.8 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingVertical: Spacing.xs, gap: Spacing.md },
  infoLabel: { ...Typography.bodySmall, color: Colors.textMuted, flex: 0.4 },
  infoValue: { ...Typography.bodySmall, color: Colors.textPrimary, flex: 0.6, textAlign: 'right' },

  notFoundIcon: { fontSize: 48, marginBottom: Spacing.base },
  notFoundText: { ...Typography.h2, color: Colors.textPrimary, marginBottom: Spacing.xl },
  goBackBtn: { backgroundColor: Colors.primary, borderRadius: BorderRadius.md, paddingVertical: Spacing.md, paddingHorizontal: Spacing.xl },
  goBackBtnText: { ...Typography.labelMedium, color: Colors.white },
});
