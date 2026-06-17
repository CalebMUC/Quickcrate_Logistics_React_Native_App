/**
 * MyTripsScreen — Phase 5
 *
 * Shows the driver's trip list from GET /driver/trips/active.
 * Tabs: Active (Confirmed | InTransit) vs History (Delivered | Completed | Cancelled).
 * Tapping an active trip goes to ActiveTrip screen.
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '@theme';
import { driverService } from '@api/driverService';
import { ActiveTrip, LoadStatus } from '@api/types';
import { DriverStackParamList } from '@navigation/types';

type Nav = NativeStackNavigationProp<DriverStackParamList>;

type TabKey = 'active' | 'history';

const ACTIVE_STATUSES: LoadStatus[]  = ['Confirmed', 'InTransit', 'Matched'];
const HISTORY_STATUSES: LoadStatus[] = ['Delivered', 'Completed', 'Cancelled', 'Disputed'];

const STATUS_COLOR: Record<string, string> = {
  Matched:   '#F59E0B',
  Confirmed: '#3B82F6',
  InTransit: '#0D47A1',
  Delivered: '#10B981',
  Completed: '#059669',
  Cancelled: '#EF4444',
  Disputed:  '#DC2626',
};

// ─── Trip Row ─────────────────────────────────────────────────

interface TripRowProps {
  trip: ActiveTrip;
  onPress: () => void;
}

// Extract city name from "Street, City" or "City" string
const cityFrom = (loc: string) => loc.split(',').pop()?.trim() ?? loc;

const TripRow: React.FC<TripRowProps> = ({ trip, onPress }) => {
  const color = STATUS_COLOR[trip.status] ?? Colors.textMuted;
  const canNavigate = ACTIVE_STATUSES.includes(trip.status);
  const pickupCity   = cityFrom(trip.pickupLocation);
  const deliveryCity = cityFrom(trip.deliveryLocation);
  const pickupDate   = new Date(trip.pickupDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  return (
    <TouchableOpacity
      style={styles.tripCard}
      onPress={onPress}
      disabled={!canNavigate}
      activeOpacity={canNavigate ? 0.8 : 1}
    >
      <View style={[styles.statusBar, { backgroundColor: color }]} />
      <View style={styles.tripContent}>
        <View style={styles.tripHeader}>
          <Text style={styles.trackingCode}>{trip.trackingCode}</Text>
          <View style={[styles.statusBadge, { backgroundColor: color + '22' }]}>
            <Text style={[styles.statusBadgeText, { color }]}>{trip.status}</Text>
          </View>
        </View>
        <Text style={styles.tripTitle} numberOfLines={1}>{trip.title}</Text>
        <View style={styles.routeRow}>
          <Text style={styles.routeCity} numberOfLines={1}>{pickupCity}</Text>
          <Text style={styles.routeArrow}> → </Text>
          <Text style={styles.routeCity} numberOfLines={1}>{deliveryCity}</Text>
        </View>
        <View style={styles.tripMeta}>
          <Text style={styles.tripMetaText}>📅 {pickupDate}</Text>
          {trip.merchantName ? <Text style={styles.tripMetaText}>💼 {trip.merchantName}</Text> : null}
          <Text style={styles.tripAmount}>KES {trip.offerAmountKES.toLocaleString()}</Text>
        </View>
        {trip.truckPlateNumber ? (
          <Text style={styles.plateText}>🚛 {trip.truckPlateNumber}</Text>
        ) : null}
        {canNavigate && (
          <Text style={styles.tapHint}>Tap to open →</Text>
        )}
      </View>
    </TouchableOpacity>
  );
};

// ─── Main Screen ─────────────────────────────────────────────

export const MyTripsScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const [trips, setTrips]       = useState<ActiveTrip[]>([]);
  const [loading, setLoading]   = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError]       = useState('');
  const [activeTab, setActiveTab] = useState<TabKey>('active');

  const fetchTrips = useCallback(async () => {
    try {
      const { data } = await driverService.getActiveTrips();
      const list = (data as any)?.trips ?? (Array.isArray(data) ? data : []);
      setTrips(list);
      setError('');
    } catch {
      setError('Could not load trips. Pull to retry.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchTrips(); }, [fetchTrips]);

  const onRefresh = () => { setRefreshing(true); fetchTrips(); };

  const activeTrips  = trips.filter(t => ACTIVE_STATUSES.includes(t.status));
  const historyTrips = trips.filter(t => HISTORY_STATUSES.includes(t.status));
  const displayed    = activeTab === 'active' ? activeTrips : historyTrips;

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Trips</Text>
        {activeTrips.length > 0 && (
          <View style={styles.activeBadge}>
            <Text style={styles.activeBadgeText}>{activeTrips.length} active</Text>
          </View>
        )}
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        {(['active', 'history'] as TabKey[]).map(tab => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
            onPress={() => setActiveTab(tab)}
            activeOpacity={0.75}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
              {tab === 'active' ? `Active (${activeTrips.length})` : `History (${historyTrips.length})`}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Error */}
      {!!error && (
        <TouchableOpacity style={styles.errorBanner} onPress={onRefresh}>
          <Text style={styles.errorText}>{error}</Text>
        </TouchableOpacity>
      )}

      {/* List */}
      {loading && !refreshing ? (
        <View style={styles.centered}><ActivityIndicator size="large" color={Colors.primary} /></View>
      ) : (
        <FlatList
          data={displayed}
          keyExtractor={t => t.id ?? t.loadId ?? t.trackingCode}
            renderItem={({ item }) => (
            <TripRow
              trip={item}
              onPress={() => {
                if (ACTIVE_STATUSES.includes(item.status)) {
                  navigation.navigate('ActiveTrip', { loadId: item.id ?? item.loadId ?? '' });
                }
              }}
            />
          )}
          contentContainerStyle={displayed.length === 0 ? styles.emptyList : styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>{activeTab === 'active' ? '🛣️' : '📋'}</Text>
              <Text style={styles.emptyTitle}>
                {activeTab === 'active' ? 'No active trips' : 'No trip history'}
              </Text>
              <Text style={styles.emptySub}>
                {activeTab === 'active'
                  ? 'Accept a load from the Browse tab to get started'
                  : 'Completed trips will appear here'}
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
};

// ─── Styles ──────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },

  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: Colors.surface, paddingHorizontal: Spacing.base, paddingVertical: Spacing.md, ...Shadows.xs },
  headerTitle: { ...Typography.h2, color: Colors.textPrimary },
  activeBadge: { backgroundColor: Colors.primary, borderRadius: BorderRadius.full, paddingHorizontal: Spacing.sm, paddingVertical: 3 },
  activeBadgeText: { ...Typography.caption, color: Colors.white, fontWeight: '700' },

  tabs: { flexDirection: 'row', backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border },
  tab: { flex: 1, paddingVertical: Spacing.md, alignItems: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabActive: { borderBottomColor: Colors.primary },
  tabText: { ...Typography.labelMedium, color: Colors.textMuted },
  tabTextActive: { color: Colors.primary, fontWeight: '700' },

  errorBanner: { backgroundColor: Colors.error + '22', padding: Spacing.md, margin: Spacing.base, borderRadius: BorderRadius.md },
  errorText: { ...Typography.bodySmall, color: Colors.error, textAlign: 'center' },

  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  list: { padding: Spacing.base, paddingBottom: Spacing['3xl'], gap: Spacing.md },
  emptyList: { flex: 1 },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 80 },
  emptyIcon: { fontSize: 52, marginBottom: Spacing.base },
  emptyTitle: { ...Typography.h2, color: Colors.textPrimary, marginBottom: Spacing.sm },
  emptySub: { ...Typography.bodyMedium, color: Colors.textMuted, textAlign: 'center', paddingHorizontal: Spacing.xl },

  tripCard: { flexDirection: 'row', backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, overflow: 'hidden', ...Shadows.card },
  statusBar: { width: 5 },
  tripContent: { flex: 1, padding: Spacing.md },
  tripHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.xs },
  trackingCode: { ...Typography.labelMedium, color: Colors.textPrimary, fontWeight: '700' },
  statusBadge: { borderRadius: BorderRadius.full, paddingHorizontal: Spacing.sm, paddingVertical: 2 },
  statusBadgeText: { ...Typography.caption, fontWeight: '700', fontSize: 11 },
  tripTitle: { ...Typography.bodySmall, color: Colors.textSecondary, marginBottom: Spacing.xs },
  routeRow: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.xs },
  routeCity: { ...Typography.bodyMedium, color: Colors.textPrimary, fontWeight: '600', flex: 1 },
  routeArrow: { ...Typography.bodyMedium, color: Colors.textMuted },
  tripMeta: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, flexWrap: 'wrap', marginTop: 2 },
  tripMetaText: { ...Typography.caption, color: Colors.textMuted },
  tripAmount: { ...Typography.labelMedium, color: Colors.success, fontWeight: '700', marginLeft: 'auto' },
  plateText: { ...Typography.caption, color: Colors.textMuted, marginTop: 4 },
  tapHint: { ...Typography.caption, color: Colors.primary, marginTop: Spacing.xs, fontWeight: '600' },
});
