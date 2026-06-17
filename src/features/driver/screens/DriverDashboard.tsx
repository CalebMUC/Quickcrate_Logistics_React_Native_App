/**
 * DriverDashboard — Live
 *
 * Real-data dashboard showing:
 *   • Greeting header with avatar initials + verification badge
 *   • Stats row: active trips / available loads / this-month earnings
 *   • Online/Offline availability toggle (calls API)
 *   • Active trip card(s) with status badge + Open Map button
 *   • Quick-action tiles (Browse, Trips, Earnings, Documents)
 *   • Verification banner when status is not Verified
 *   • Pull-to-refresh
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '@theme';
import { useAuthStore } from '@store/authStore';
import { driverService } from '@api/driverService';
import { ActiveTrip, DriverEarnings } from '@api/types';
import { DriverTabParamList, DriverStackParamList } from '@navigation/types';
import { PaginatedResponse } from '@api/driverService';

// ─── Navigation type ─────────────────────────────────────────

type DashboardNav = CompositeNavigationProp<
  BottomTabNavigationProp<DriverTabParamList, 'DriverDashboard'>,
  NativeStackNavigationProp<DriverStackParamList>
>;

// ─── Status colour map ────────────────────────────────────────

const STATUS_COLOR: Record<string, string> = {
  Matched:   '#9333EA',
  Confirmed: '#1565C0',
  InTransit: '#E65100',
  Delivered: '#2E7D32',
  Completed: '#1B5E20',
  Cancelled: '#C62828',
  Disputed:  '#B71C1C',
};

// ─── Stat Card ────────────────────────────────────────────────

const StatCard: React.FC<{
  label: string;
  value: string;
  accent: string;
  loading?: boolean;
}> = ({ label, value, accent, loading }) => (
  <View style={[styles.statCard, { borderTopColor: accent }]}>
    {loading
      ? <ActivityIndicator size="small" color={accent} />
      : <Text style={[styles.statValue, { color: accent }]}>{value}</Text>}
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

// ─── Quick Action Tile ────────────────────────────────────────

const ActionTile: React.FC<{
  icon: string;
  label: string;
  accent: string;
  onPress: () => void;
}> = ({ icon, label, accent, onPress }) => (
  <TouchableOpacity
    style={[styles.actionTile, { borderColor: accent + '33' }]}
    onPress={onPress}
    activeOpacity={0.75}
  >
    <View style={[styles.actionTileIcon, { backgroundColor: accent + '18' }]}>
      <Text style={styles.actionTileEmoji}>{icon}</Text>
    </View>
    <Text style={styles.actionTileLabel}>{label}</Text>
  </TouchableOpacity>
);

// ─── Active Trip Card ─────────────────────────────────────────

const TripCard: React.FC<{
  trip: ActiveTrip;
  onOpen: () => void;
}> = ({ trip, onOpen }) => {
  const color = STATUS_COLOR[trip.status] ?? Colors.textMuted;
  return (
    <View style={styles.tripCard}>
      {/* Status + tracking code */}
      <View style={styles.tripCardHeader}>
        <View style={[styles.statusBadge, { backgroundColor: color + '1A' }]}>
          <View style={[styles.statusDot, { backgroundColor: color }]} />
          <Text style={[styles.statusText, { color }]}>{trip.status}</Text>
        </View>
        <Text style={styles.trackingCode}>#{trip.trackingCode}</Text>
      </View>

      {/* Route */}
      <Text style={styles.tripRoute} numberOfLines={1}>
        📦  {trip.pickupLocation}  →  {trip.deliveryLocation}
      </Text>

      {/* Detail row */}
      <View style={styles.tripDetails}>
        {trip.distanceKm != null && (
          <Text style={styles.tripDetail}>📏 {trip.distanceKm} km</Text>
        )}
        {trip.agreeAmountKES != null && (
          <Text style={styles.tripDetail}>
            💰 KES {trip.agreeAmountKES.toLocaleString()}
          </Text>
        )}
      </View>

      {/* Open map button */}
      <TouchableOpacity style={styles.openMapBtn} onPress={onOpen} activeOpacity={0.85}>
        <Text style={styles.openMapBtnText}>🗺  Open Map</Text>
      </TouchableOpacity>
    </View>
  );
};

// ─── Main Screen ─────────────────────────────────────────────

export const DriverDashboard: React.FC = () => {
  const { user } = useAuthStore();
  const navigation = useNavigation<DashboardNav>();

  const firstName  = user?.fullName?.split(' ')[0] ?? 'Driver';
  const initials   = user?.fullName
    ?.split(' ')
    .slice(0, 2)
    .map(n => n[0])
    .join('')
    .toUpperCase() ?? '?';
  const isVerified = user?.verificationStatus === 'Verified';

  const [loading,       setLoading]       = useState(true);
  const [refreshing,    setRefreshing]     = useState(false);
  const [activeTrips,   setActiveTrips]    = useState<ActiveTrip[]>([]);
  const [earnings,      setEarnings]       = useState<DriverEarnings | null>(null);
  const [availableCount, setAvailableCount] = useState<number | null>(null);
  const [isOnline,      setIsOnline]       = useState(false);
  const [togglingOnline, setTogglingOnline] = useState(false);

  // ── Fetch all dashboard data in parallel ─────────────────
  const fetchAll = useCallback(async () => {
    try {
      const [tripsRes, earningsRes, loadsRes] = await Promise.allSettled([
        driverService.getActiveTrips(),
        driverService.getEarnings(),
        driverService.getAvailableLoads(1, 1),
      ]);

      if (tripsRes.status === 'fulfilled') {
        const d = tripsRes.value.data as any;
        const list: ActiveTrip[] = d?.trips ?? (Array.isArray(d) ? d : []);
        setActiveTrips(list.filter(t =>
          !['Completed', 'Cancelled', 'Disputed'].includes(t.status)
        ));
      }

      if (earningsRes.status === 'fulfilled') {
        setEarnings(earningsRes.value.data);
      }

      if (loadsRes.status === 'fulfilled') {
        const d = loadsRes.value.data as PaginatedResponse<any>;
        setAvailableCount(d?.totalCount ?? null);
      }
    } catch {
      // Silently handled per-call above via allSettled
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const onRefresh = () => { setRefreshing(true); fetchAll(); };

  // ── Availability toggle ───────────────────────────────────
  const handleToggleOnline = async () => {
    setTogglingOnline(true);
    try {
      const { data } = await driverService.toggleAvailability();
      setIsOnline(data.isAvailable);
    } catch {
      Alert.alert('Error', 'Could not update availability. Try again.');
    } finally {
      setTogglingOnline(false);
    }
  };

  // ── Derived stat strings ──────────────────────────────────
  const monthKES = earnings != null
    ? `KES ${earnings.thisMonthGrossKES.toLocaleString()}`
    : '—';
  const activeTripCount  = loading ? '—' : String(activeTrips.length);
  const availableLoads   = availableCount != null ? String(availableCount) : '—';

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[Colors.primary]}
            tintColor={Colors.primary}
          />
        }
      >
        {/* ── Header ─────────────────────────────────────────── */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.greeting}>Welcome back 👋</Text>
            <Text style={styles.name}>{firstName}</Text>
          </View>
          <View style={styles.headerRight}>
            {/* Verification chip */}
            <View style={[
              styles.verifiedChip,
              { backgroundColor: isVerified ? Colors.successLight : Colors.warningLight },
            ]}>
              <Text style={[
                styles.verifiedChipText,
                { color: isVerified ? Colors.success : Colors.warning },
              ]}>
                {isVerified ? '✓ Verified' : '⏳ Pending'}
              </Text>
            </View>
            {/* Avatar */}
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
          </View>
        </View>

        {/* ── Stats Row ──────────────────────────────────────── */}
        <View style={styles.statsRow}>
          <StatCard
            label="Active Trips"
            value={activeTripCount}
            accent={Colors.accentMedium}
            loading={loading}
          />
          <StatCard
            label="Available"
            value={availableLoads}
            accent={Colors.primary}
            loading={loading}
          />
          <StatCard
            label="This Month"
            value={monthKES}
            accent={Colors.success}
            loading={loading}
          />
        </View>

        {/* ── Online Toggle ───────────────────────────────────── */}
        <View style={styles.section}>
          <View style={[
            styles.onlineCard,
            isOnline ? styles.onlineCardActive : styles.onlineCardInactive,
          ]}>
            <View style={styles.onlineCardLeft}>
              <View style={[
                styles.onlineDot,
                { backgroundColor: isOnline ? Colors.success : Colors.textMuted },
              ]} />
              <View>
                <Text style={styles.onlineTitle}>
                  {isOnline ? 'You are Online' : 'You are Offline'}
                </Text>
                <Text style={styles.onlineSubtitle}>
                  {isOnline
                    ? 'Merchants can match you with loads'
                    : 'Toggle to start receiving load requests'}
                </Text>
              </View>
            </View>
            {togglingOnline
              ? <ActivityIndicator color={Colors.primary} />
              : (
                <Switch
                  value={isOnline}
                  onValueChange={handleToggleOnline}
                  trackColor={{ false: Colors.borderLight, true: Colors.successLight }}
                  thumbColor={isOnline ? Colors.success : Colors.textMuted}
                />
              )
            }
          </View>
        </View>

        {/* ── Active Trips ────────────────────────────────────── */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Active Trips</Text>
            <TouchableOpacity onPress={() => navigation.navigate('MyTrips')}>
              <Text style={styles.sectionLink}>View all</Text>
            </TouchableOpacity>
          </View>

          {loading ? (
            <View style={styles.loadingCard}>
              <ActivityIndicator color={Colors.primary} />
            </View>
          ) : activeTrips.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyIcon}>🚛</Text>
              <Text style={styles.emptyTitle}>No active trips</Text>
              <Text style={styles.emptySubtitle}>
                Accept a load from Browse to start a trip
              </Text>
              <TouchableOpacity
                style={styles.emptyAction}
                onPress={() => navigation.navigate('AvailableLoads')}
                activeOpacity={0.85}
              >
                <Text style={styles.emptyActionText}>Browse Loads</Text>
              </TouchableOpacity>
            </View>
          ) : (
            activeTrips.map(trip => (
              <TripCard
                key={trip.id ?? trip.loadId}
                trip={trip}
                onOpen={() => navigation.navigate('ActiveTrip', {
                  loadId: trip.id ?? trip.loadId ?? '',
                })}
              />
            ))
          )}
        </View>

        {/* ── Quick Actions ────────────────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionsGrid}>
            <ActionTile
              icon="🔍"
              label="Browse Loads"
              accent={Colors.primary}
              onPress={() => navigation.navigate('AvailableLoads')}
            />
            <ActionTile
              icon="🗂"
              label="My Trips"
              accent={Colors.accentMedium}
              onPress={() => navigation.navigate('MyTrips')}
            />
            <ActionTile
              icon="💰"
              label="Earnings"
              accent={Colors.success}
              onPress={() => navigation.navigate('Earnings')}
            />
            <ActionTile
              icon="📄"
              label="Documents"
              accent="#9333EA"
              onPress={() => navigation.navigate('DriverDocuments')}
            />
          </View>
        </View>

        {/* ── Verification Banner ──────────────────────────────── */}
        {!isVerified && (
          <TouchableOpacity
            style={styles.section}
            activeOpacity={0.85}
            onPress={() => navigation.navigate('DriverDocuments')}
          >
            <View style={styles.verificationBanner}>
              <Text style={styles.verificationIcon}>⚠️</Text>
              <View style={styles.verificationText}>
                <Text style={styles.verificationTitle}>Verification Pending</Text>
                <Text style={styles.verificationSubtitle}>
                  Upload your documents to get verified and accept loads.
                  Tap to upload →
                </Text>
              </View>
            </View>
          </TouchableOpacity>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

// ─── Styles ───────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe:    { flex: 1, backgroundColor: Colors.background },
  scroll:  { flex: 1 },
  content: { paddingBottom: 100 },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.white,
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.base,
    paddingBottom: Spacing.md,
    ...Shadows.xs,
  },
  headerLeft:  { gap: 2 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  greeting:    { ...Typography.bodySmall, color: Colors.textSecondary },
  name:        { ...Typography.h2, color: Colors.textPrimary },

  verifiedChip: {
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
  },
  verifiedChipText: { ...Typography.caption, fontWeight: '700' },

  avatar: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: Colors.primary,
    justifyContent: 'center', alignItems: 'center',
  },
  avatarText: { ...Typography.labelMedium, color: Colors.white, fontWeight: '700' },

  // Stats
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.base,
    paddingBottom: Spacing.sm,
    gap: Spacing.sm,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    alignItems: 'center',
    borderTopWidth: 3,
    minHeight: 72,
    justifyContent: 'center',
    ...Shadows.sm,
  },
  statValue: { ...Typography.h3, marginBottom: 2 },
  statLabel: { ...Typography.caption, color: Colors.textSecondary, textAlign: 'center' },

  // Section
  section:       { paddingHorizontal: Spacing.base, marginTop: Spacing.base },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.sm },
  sectionTitle:  { ...Typography.labelLarge, color: Colors.textPrimary, marginBottom: Spacing.sm },
  sectionLink:   { ...Typography.labelSmall, color: Colors.primary },

  // Online card
  onlineCard: {
    borderRadius: BorderRadius.md,
    padding: Spacing.base,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1.5,
    ...Shadows.sm,
  },
  onlineCardActive:   { backgroundColor: Colors.successLight, borderColor: Colors.success + '55' },
  onlineCardInactive: { backgroundColor: Colors.white, borderColor: Colors.border },
  onlineCardLeft:     { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, flex: 1 },
  onlineDot:          { width: 10, height: 10, borderRadius: 5 },
  onlineTitle:        { ...Typography.labelMedium, color: Colors.textPrimary },
  onlineSubtitle:     { ...Typography.caption, color: Colors.textSecondary, marginTop: 2, flexShrink: 1 },

  // Trip card
  tripCard: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.md,
    padding: Spacing.base,
    marginBottom: Spacing.sm,
    ...Shadows.sm,
  },
  tripCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.sm },
  statusBadge:    { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: BorderRadius.full, paddingHorizontal: 8, paddingVertical: 3 },
  statusDot:      { width: 7, height: 7, borderRadius: 4 },
  statusText:     { ...Typography.caption, fontWeight: '700' },
  trackingCode:   { ...Typography.caption, color: Colors.textSecondary },
  tripRoute:      { ...Typography.bodyMedium, color: Colors.textPrimary, fontWeight: '600', marginBottom: Spacing.sm },
  tripDetails:    { flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.md },
  tripDetail:     { ...Typography.bodySmall, color: Colors.textSecondary },
  openMapBtn: {
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.sm,
    paddingVertical: 10,
    alignItems: 'center',
    ...Shadows.button,
  },
  openMapBtnText: { ...Typography.labelMedium, color: Colors.white, fontWeight: '700' },

  // Empty state
  loadingCard: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.md,
    padding: Spacing.xl,
    alignItems: 'center',
    ...Shadows.sm,
  },
  emptyCard: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.md,
    padding: Spacing.xl,
    alignItems: 'center',
    ...Shadows.sm,
  },
  emptyIcon:     { fontSize: 36, marginBottom: Spacing.sm },
  emptyTitle:    { ...Typography.labelLarge, color: Colors.textPrimary, marginBottom: 4 },
  emptySubtitle: { ...Typography.bodySmall, color: Colors.textSecondary, textAlign: 'center', marginBottom: Spacing.base },
  emptyAction: {
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.full,
    paddingVertical: 10,
    paddingHorizontal: Spacing.xl,
  },
  emptyActionText: { ...Typography.labelMedium, color: Colors.white, fontWeight: '700' },

  // Quick actions grid
  actionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  actionTile: {
    width: '47.5%',
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.md,
    padding: Spacing.base,
    alignItems: 'center',
    borderWidth: 1.5,
    ...Shadows.sm,
    gap: Spacing.sm,
  },
  actionTileIcon:  { width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center' },
  actionTileEmoji: { fontSize: 22 },
  actionTileLabel: { ...Typography.labelMedium, color: Colors.textPrimary, textAlign: 'center' },

  // Verification banner
  verificationBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.warningLight,
    borderRadius: BorderRadius.md,
    padding: Spacing.base,
    borderLeftWidth: 4,
    borderLeftColor: Colors.warning,
  },
  verificationIcon:     { fontSize: 24 },
  verificationText:     { flex: 1 },
  verificationTitle:    { ...Typography.labelMedium, color: Colors.warning, fontWeight: '700' },
  verificationSubtitle: { ...Typography.bodySmall, color: Colors.textSecondary, marginTop: 3 },
});
