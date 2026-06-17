/**
 * LoadsScreen — Phase 4
 *
 * Shows all the merchant's loads with status filter chips.
 * Tapping a row navigates to LoadDetailsScreen.
 *
 * Features:
 *  - Filterable by status chip
 *  - Paginated FlatList (load-more on end-reached)
 *  - Pull-to-refresh
 *  - Empty & error states
 *  - FAB-style "New Load" button navigates to CreateLoad
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '@theme';
import { merchantService } from '@api/merchantService';
import { LoadSummary, LoadStatus } from '@api/types';
import { MerchantStackParamList } from '@navigation/types';

type Nav = NativeStackNavigationProp<MerchantStackParamList>;

// ─── Status Config ────────────────────────────────────────────

interface StatusChip {
  label: string;
  value: LoadStatus | 'All';
  color: string;
}

const CHIPS: StatusChip[] = [
  { label: 'All',         value: 'All',        color: Colors.primary     },
  { label: 'Active',      value: 'InTransit',  color: Colors.statusInTransit },
  { label: 'Confirmed',   value: 'Confirmed',  color: Colors.statusConfirmed },
  { label: 'Pending',     value: 'Published',  color: Colors.statusPublished },
  { label: 'Completed',   value: 'Completed',  color: Colors.statusCompleted },
  { label: 'Cancelled',   value: 'Cancelled',  color: Colors.statusCancelled },
];

const STATUS_LABELS: Record<LoadStatus, string> = {
  Draft:      'Draft',
  Published:  'Open',
  Matched:    'Matched',
  Confirmed:  'Confirmed',
  InTransit:  'In Transit',
  Delivered:  'Delivered',
  Completed:  'Completed',
  Cancelled:  'Cancelled',
  Disputed:   'Disputed',
};

const STATUS_COLORS: Record<LoadStatus, string> = {
  Draft:      Colors.statusDraft,
  Published:  Colors.statusPublished,
  Matched:    Colors.statusMatched,
  Confirmed:  Colors.statusConfirmed,
  InTransit:  Colors.statusInTransit,
  Delivered:  Colors.statusDelivered,
  Completed:  Colors.statusCompleted,
  Cancelled:  Colors.statusCancelled,
  Disputed:   Colors.statusDisputed,
};

// ─── Load Card ────────────────────────────────────────────────

interface LoadCardProps {
  item: LoadSummary;
  onPress: () => void;
}

const LoadCard: React.FC<LoadCardProps> = ({ item, onPress }) => {
  const statusColor = STATUS_COLORS[item.status] ?? Colors.textMuted;
  const dateStr = new Date(item.pickupDate).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.75}>
      {/* Route row */}
      <View style={styles.cardRoute}>
        <View style={styles.routeCol}>
          <Text style={styles.cityLabel} numberOfLines={1}>{item.pickupCity}</Text>
          <Text style={styles.routeArrow}>→</Text>
          <Text style={styles.cityLabel} numberOfLines={1}>{item.deliveryCity}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: statusColor + '22' }]}>
          <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
          <Text style={[styles.statusText, { color: statusColor }]}>
            {STATUS_LABELS[item.status]}
          </Text>
        </View>
      </View>

      {/* Title */}
      <Text style={styles.cardTitle} numberOfLines={1}>{item.title}</Text>

      {/* Footer row */}
      <View style={styles.cardFooter}>
        <Text style={styles.trackingCode}>#{item.trackingCode}</Text>
        <View style={styles.footerRight}>
          <Text style={styles.dateText}>{dateStr}</Text>
          <Text style={styles.amountText}>
            KES {(item.offerAmountKES ?? 0).toLocaleString()}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

// ─── Main Screen ─────────────────────────────────────────────

const PAGE_SIZE = 12;

export const LoadsScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const [loads, setLoads] = useState<LoadSummary[]>([]);
  const [activeFilter, setActiveFilter] = useState<LoadStatus | 'All'>('All');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);   // true so no empty-state flash on mount
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isLoadingMore = useRef(false);

  const fetchLoads = useCallback(
    async (pageNum: number, filter: LoadStatus | 'All', replace: boolean) => {
      setLoading(true);
      setError(null);
      try {
        const status = filter === 'All' ? undefined : filter;
        const { data } = await merchantService.getLoads(pageNum, PAGE_SIZE, status);
        const items = data.items ?? [];
        setLoads(prev => replace ? items : [...prev, ...items]);
        setHasMore(data.hasNextPage ?? false);
        setPage(pageNum);
      } catch (err: any) {
        const msg = err?.response?.data?.message ?? 'Failed to load shipments.';
        setError(msg);
      } finally {
        setLoading(false);
        isLoadingMore.current = false;
      }
    },
    [],
  );

  useEffect(() => {
    fetchLoads(1, activeFilter, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeFilter]);

  useFocusEffect(
    useCallback(() => {
      fetchLoads(1, activeFilter, true);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeFilter]),
  );

  const handleRefresh = () => {
    setRefreshing(true);
    fetchLoads(1, activeFilter, true).finally(() => setRefreshing(false));
  };

  const handleLoadMore = () => {
    if (!hasMore || loading || isLoadingMore.current) return;
    isLoadingMore.current = true;
    fetchLoads(page + 1, activeFilter, false);
  };

  const renderFooter = () => {
    if (!loading || refreshing || loads.length === 0) return null;
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator color={Colors.primary} />
      </View>
    );
  };

  const renderEmpty = () => {
    if (loading) return null;
    return (
      <View style={styles.emptyState}>
        <Text style={styles.emptyIcon}>📦</Text>
        <Text style={styles.emptyTitle}>No loads found</Text>
        <Text style={styles.emptySubtitle}>
          {activeFilter === 'All'
            ? "You haven't created any loads yet."
            : `No ${activeFilter.toLowerCase()} loads.`}
        </Text>
        {activeFilter === 'All' && (
          <TouchableOpacity
            style={styles.emptyBtn}
            onPress={() => navigation.navigate('MerchantTabs', { screen: 'CreateLoad' })}
          >
            <Text style={styles.emptyBtnText}>Create First Load</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Loads</Text>
        <TouchableOpacity
          style={styles.newBtn}
          onPress={() => navigation.navigate('MerchantTabs', { screen: 'CreateLoad' })}
          activeOpacity={0.85}
        >
          <Text style={styles.newBtnText}>+ New</Text>
        </TouchableOpacity>
      </View>

      {/* Filter Chips */}
      <FlatList
        data={CHIPS}
        keyExtractor={c => c.value}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsContainer}
        style={styles.chipsRow}
        renderItem={({ item: chip }) => {
          const active = activeFilter === chip.value;
          return (
            <TouchableOpacity
              style={[
                styles.chip,
                active && { backgroundColor: chip.color, borderColor: chip.color },
              ]}
              onPress={() => setActiveFilter(chip.value)}
              activeOpacity={0.75}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {chip.label}
              </Text>
            </TouchableOpacity>
          );
        }}
      />

      {/* Error banner */}
      {error ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorBannerText}>{error}</Text>
          <TouchableOpacity onPress={() => fetchLoads(1, activeFilter, true)}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Loads list */}
      {loading && loads.length === 0 && !refreshing ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : (
      <FlatList
        data={loads}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <LoadCard
            item={item}
            onPress={() => navigation.navigate('LoadDetails', { loadId: item.id })}
          />
        )}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[Colors.primary]}
            tintColor={Colors.primary}
          />
        }
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.3}
        ListFooterComponent={renderFooter}
        ListEmptyComponent={renderEmpty}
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
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.md,
    backgroundColor: Colors.surface,
    ...Shadows.xs,
  },
  headerTitle: { ...Typography.h2, color: Colors.textPrimary },
  newBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
    borderRadius: BorderRadius.full,
    ...Shadows.button,
  },
  newBtnText: { ...Typography.labelMedium, color: Colors.white, fontSize: 13 },

  chipsRow: { maxHeight: 52, backgroundColor: Colors.surface },
  chipsContainer: {
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
  },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  chipText: { ...Typography.labelSmall, color: Colors.textSecondary, fontSize: 12 },
  chipTextActive: { color: Colors.white },

  errorBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.errorLight,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.sm,
  },
  errorBannerText: { ...Typography.bodySmall, color: Colors.error, flex: 1 },
  retryText: { ...Typography.labelSmall, color: Colors.error, textDecorationLine: 'underline' },

  listContent: { padding: Spacing.base, paddingBottom: 32, flexGrow: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  card: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.base,
    marginBottom: Spacing.md,
    ...Shadows.card,
  },
  cardRoute: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  routeCol: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 6 },
  cityLabel: { ...Typography.labelMedium, color: Colors.textPrimary, fontSize: 13 },
  routeArrow: { ...Typography.bodyMedium, color: Colors.textMuted, fontSize: 13 },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BorderRadius.full,
    gap: 4,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 11, fontWeight: '600' },
  cardTitle: { ...Typography.bodyMedium, color: Colors.textPrimary, fontWeight: '500', marginBottom: 8 },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  trackingCode: { ...Typography.caption, color: Colors.textMuted },
  footerRight: { flexDirection: 'row', gap: Spacing.md, alignItems: 'center' },
  dateText: { ...Typography.caption, color: Colors.textMuted },
  amountText: { ...Typography.labelMedium, color: Colors.primary, fontSize: 13 },

  footerLoader: { paddingVertical: Spacing.lg, alignItems: 'center' },

  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80 },
  emptyIcon: { fontSize: 56, marginBottom: Spacing.base },
  emptyTitle: { ...Typography.h3 ?? Typography.h2, color: Colors.textPrimary, marginBottom: Spacing.sm, fontSize: 18 },
  emptySubtitle: { ...Typography.bodyMedium, color: Colors.textSecondary, textAlign: 'center', lineHeight: 22, marginBottom: Spacing.xl },
  emptyBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    ...Shadows.button,
  },
  emptyBtnText: { ...Typography.labelMedium, color: Colors.white },
});
