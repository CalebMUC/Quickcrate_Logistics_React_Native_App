/**
 * AvailableLoadsScreen — Phase 5
 *
 * Shows paginated available loads for the driver to browse.
 * Filter chips for vehicle type. Tapping a load opens LoadBid
 * (detail + Accept button).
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
  TextInput,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '@theme';
import { driverService } from '@api/driverService';
import { AvailableLoad, VehicleType } from '@api/types';
import { DriverStackParamList } from '@navigation/types';

type Nav = NativeStackNavigationProp<DriverStackParamList>;

const PAGE_SIZE = 15;

const VEHICLE_FILTERS: { label: string; value: VehicleType | 'All' }[] = [
  { label: 'All',          value: 'All'        },
  { label: 'Pickup Truck', value: 'PickupTruck' },
  { label: 'Medium Truck', value: 'MediumTruck' },
  { label: 'Large Rig',    value: 'LargeRig'   },
  { label: 'Trailer',      value: 'Trailer'    },
];

// ─── Load Card ────────────────────────────────────────────────

interface LoadCardProps {
  load: AvailableLoad;
  onPress: () => void;
}

const LoadCard: React.FC<LoadCardProps> = ({ load, onPress }) => (
  <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.82}>
    {/* Route header */}
    <View style={styles.cardHeader}>
      <View style={styles.routeRow}>
        <Text style={styles.city}>{load.pickupCity}</Text>
        <Text style={styles.arrow}> → </Text>
        <Text style={styles.city}>{load.deliveryCity}</Text>
      </View>
      <Text style={styles.amount}>KES {(load.offerAmountKES ?? 0).toLocaleString()}</Text>
    </View>

    {/* Meta chips */}
    <View style={styles.metaRow}>
      <MetaChip icon="🚛" label={load.requiredVehicleType} />
      <MetaChip icon="⚖️" label={`${load.weightTons}t`} />
      <MetaChip icon="📏" label={`${load.distanceKm} km`} />
      <MetaChip icon="📅" label={new Date(load.pickupDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })} />
    </View>

    {/* Cargo + merchant */}
    <Text style={styles.cargo} numberOfLines={2}>{load.cargoDescription}</Text>
    <Text style={styles.merchant}>By {load.merchantName}</Text>

    {/* Pickup address */}
    <Text style={styles.address} numberOfLines={1}>📍 {load.pickupAddress}</Text>
  </TouchableOpacity>
);

const MetaChip: React.FC<{ icon: string; label: string }> = ({ icon, label }) => (
  <View style={styles.chip}>
    <Text style={styles.chipText}>{icon} {label}</Text>
  </View>
);

// ─── Main Screen ─────────────────────────────────────────────

export const AvailableLoadsScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();

  const [loads, setLoads]         = useState<AvailableLoad[]>([]);
  const [page, setPage]           = useState(1);
  const [hasMore, setHasMore]     = useState(true);
  const [loading, setLoading]     = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError]         = useState('');
  const [filter, setFilter]       = useState<VehicleType | 'All'>('All');
  const [search, setSearch]       = useState('');

  const fetchLoads = useCallback(async (p: number, vt: VehicleType | 'All', reset = false) => {
    try {
      const { data } = await driverService.getAvailableLoads(
        p,
        PAGE_SIZE,
        vt === 'All' ? undefined : vt,
      );
      const items = data.items ?? [];
      setLoads(prev => reset ? items : [...prev, ...items]);
      setHasMore(data.hasNextPage ?? false);
      setError('');
    } catch {
      setError('Could not load available loads. Pull to retry.');
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    setPage(1);
    fetchLoads(1, filter, true);
  }, [filter, fetchLoads]);

  const onRefresh = () => {
    setRefreshing(true);
    setPage(1);
    fetchLoads(1, filter, true);
  };

  const onEndReached = () => {
    if (!hasMore || loadingMore || loading) return;
    const nextPage = page + 1;
    setPage(nextPage);
    setLoadingMore(true);
    fetchLoads(nextPage, filter, false);
  };

  const filtered = search.trim()
    ? loads.filter(l =>
        l.pickupCity.toLowerCase().includes(search.toLowerCase()) ||
        l.deliveryCity.toLowerCase().includes(search.toLowerCase()) ||
        l.cargoDescription.toLowerCase().includes(search.toLowerCase()),
      )
    : loads;

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Available Loads</Text>
        <View style={styles.liveChip}>
          <View style={styles.liveDot} />
          <Text style={styles.liveText}>Live</Text>
        </View>
      </View>

      {/* Search bar */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search city or cargo…"
          placeholderTextColor={Colors.textMuted}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      {/* Vehicle type filter chips */}
      <FlatList
        data={VEHICLE_FILTERS}
        keyExtractor={i => i.value}
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterRow}
        contentContainerStyle={styles.filterList}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.filterChip, filter === item.value && styles.filterChipActive]}
            onPress={() => setFilter(item.value)}
            activeOpacity={0.75}
          >
            <Text style={[styles.filterChipText, filter === item.value && styles.filterChipTextActive]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        )}
      />

      {/* Error banner */}
      {!!error && (
        <TouchableOpacity style={styles.errorBanner} onPress={onRefresh}>
          <Text style={styles.errorText}>{error} Tap to retry.</Text>
        </TouchableOpacity>
      )}

      {/* List */}
      {loading && !refreshing ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={l => l.id}
          renderItem={({ item }) => (
            <LoadCard load={item} onPress={() => navigation.navigate('LoadBid', { loadId: item.id })} />
          )}
          contentContainerStyle={filtered.length === 0 ? styles.emptyList : styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
          onEndReached={onEndReached}
          onEndReachedThreshold={0.4}
          ListFooterComponent={loadingMore ? <ActivityIndicator color={Colors.primary} style={{ marginVertical: Spacing.base }} /> : null}
          ListEmptyComponent={
            !loading ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyIcon}>🔍</Text>
                <Text style={styles.emptyTitle}>No loads available</Text>
                <Text style={styles.emptySub}>Pull down to refresh or change the filter</Text>
              </View>
            ) : null
          }
        />
      )}
    </SafeAreaView>
  );
};

// ─── Styles ──────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    ...Shadows.xs,
  },
  headerTitle: { ...Typography.h2, color: Colors.textPrimary },
  liveChip: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: Colors.successLight ?? Colors.success + '22', borderRadius: BorderRadius.full, paddingHorizontal: Spacing.sm, paddingVertical: 4 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: Colors.success },
  liveText: { ...Typography.caption, color: Colors.success, fontWeight: '700' },

  searchContainer: { paddingHorizontal: Spacing.base, paddingVertical: Spacing.sm, backgroundColor: Colors.surface },
  searchInput: {
    height: 42,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing.base,
    ...Typography.bodySmall,
    color: Colors.textPrimary,
    backgroundColor: Colors.background,
  },

  filterRow: { flexGrow: 0, flexShrink: 0 },
  filterList: { paddingHorizontal: Spacing.base, paddingVertical: Spacing.sm, gap: Spacing.sm, alignItems: 'center' },
  filterChip: { paddingHorizontal: Spacing.md, paddingVertical: 7, borderRadius: BorderRadius.full, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, alignSelf: 'flex-start' },
  filterChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterChipText: { ...Typography.labelSmall, color: Colors.textSecondary },
  filterChipTextActive: { color: Colors.white },

  errorBanner: { backgroundColor: Colors.errorLight ?? Colors.error + '22', padding: Spacing.md, marginHorizontal: Spacing.base, marginBottom: Spacing.sm, borderRadius: BorderRadius.md },
  errorText: { ...Typography.bodySmall, color: Colors.error, textAlign: 'center' },

  list: { padding: Spacing.base, paddingBottom: Spacing['3xl'], gap: Spacing.md },
  emptyList: { flex: 1 },

  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 80 },
  emptyIcon: { fontSize: 52, marginBottom: Spacing.base },
  emptyTitle: { ...Typography.h2, color: Colors.textPrimary, marginBottom: Spacing.sm },
  emptySub: { ...Typography.bodyMedium, color: Colors.textMuted, textAlign: 'center' },

  card: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.base,
    ...Shadows.card,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: Spacing.sm },
  routeRow: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  city: { ...Typography.labelMedium, color: Colors.textPrimary, fontWeight: '700' },
  arrow: { ...Typography.bodySmall, color: Colors.textMuted },
  amount: { ...Typography.labelMedium, color: Colors.success, fontWeight: '700' },

  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs, marginBottom: Spacing.sm },
  chip: { backgroundColor: Colors.primaryPale, borderRadius: BorderRadius.sm, paddingHorizontal: Spacing.sm, paddingVertical: 3 },
  chipText: { ...Typography.caption, color: Colors.primary, fontWeight: '600' },

  cargo: { ...Typography.bodySmall, color: Colors.textSecondary, marginBottom: 4 },
  merchant: { ...Typography.caption, color: Colors.textMuted, fontStyle: 'italic', marginBottom: 4 },
  address: { ...Typography.caption, color: Colors.textMuted },
});
