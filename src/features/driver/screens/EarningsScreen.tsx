/**
 * EarningsScreen — Phase 5
 *
 * Shows driver earnings summary from GET /driver/earnings:
 *   • Top metrics cards (Net, Pending, This Month)
 *   • Platform fee explainer
 *   • Recent earnings list (EarningEntry[])
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '@theme';
import { driverService } from '@api/driverService';
import { DriverEarnings, EarningEntry } from '@api/types';

// ─── Metric Card ─────────────────────────────────────────────

const MetricCard: React.FC<{
  label: string;
  value: string;
  accent: string;
  sub?: string;
}> = ({ label, value, accent, sub }) => (
  <View style={[styles.metricCard, { borderTopColor: accent }]}>
    <Text style={[styles.metricValue, { color: accent }]}>{value}</Text>
    <Text style={styles.metricLabel}>{label}</Text>
    {sub ? <Text style={styles.metricSub}>{sub}</Text> : null}
  </View>
);

// ─── Earning Row ─────────────────────────────────────────────

const PAYMENT_COLOR: Record<string, string> = {
  Paid: '#10B981',
  Pending: '#F59E0B',
  Failed: '#EF4444',
};

const EarningRow: React.FC<{ entry: EarningEntry }> = ({ entry }) => {
  const color = PAYMENT_COLOR[entry.status] ?? Colors.textMuted;
  return (
    <View style={styles.entryRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.entryCode}>{entry.trackingCode}</Text>
        <Text style={styles.entryDate}>{new Date(entry.completedAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</Text>
      </View>
      <View style={styles.entryAmounts}>
        <Text style={styles.entryNet}>+KES {(entry.netAmountKES ?? 0).toLocaleString()}</Text>
        <Text style={styles.entryFee}>Fee: KES {(entry.platformFeeKES ?? 0).toLocaleString()}</Text>
        <View style={[styles.payBadge, { backgroundColor: color + '22' }]}>
          <Text style={[styles.payBadgeText, { color }]}>{entry.status}</Text>
        </View>
      </View>
    </View>
  );
};

// ─── Main Screen ─────────────────────────────────────────────

export const EarningsScreen: React.FC = () => {
  const [earnings, setEarnings] = useState<DriverEarnings | null>(null);
  const [loading, setLoading]   = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError]       = useState('');

  const fetchEarnings = useCallback(async () => {
    try {
      const { data } = await driverService.getEarnings();
      setEarnings(data);
      setError('');
    } catch {
      setError('Could not load earnings. Pull to retry.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchEarnings(); }, [fetchEarnings]);
  const onRefresh = () => { setRefreshing(true); fetchEarnings(); };

  const fmtKES = (n: number | undefined | null) => `KES ${(n ?? 0).toLocaleString()}`;

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Earnings</Text>
        </View>
        <View style={styles.centered}><ActivityIndicator size="large" color={Colors.primary} /></View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <FlatList
        data={earnings?.recentEarnings ?? []}
        keyExtractor={e => e.loadId}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
        ListHeaderComponent={
          <>
            {/* Header */}
            <View style={styles.header}>
              <Text style={styles.headerTitle}>Earnings</Text>
            </View>

            {/* Error */}
            {!!error && (
              <TouchableOpacity style={styles.errorBanner} onPress={onRefresh}>
                <Text style={styles.errorBannerText}>{error}</Text>
              </TouchableOpacity>
            )}

            {/* Metrics */}
            <View style={styles.metricsGrid}>
              <MetricCard label="Net Earnings" value={fmtKES(earnings?.totalNetEarningsKES ?? 0)} accent={Colors.success} />
              <MetricCard label="Pending" value={fmtKES(earnings?.totalPendingKES ?? 0)} accent={Colors.warning} />
            </View>
            <View style={styles.metricsGrid}>
              <MetricCard label="This Month" value={fmtKES(earnings?.thisMonthGrossKES ?? 0)} accent={Colors.primary} sub={`${earnings?.thisMonthTrips ?? 0} trips`} />
              <MetricCard label="Total Trips" value={String(earnings?.totalTrips ?? 0)} accent={Colors.accent} sub={`Avg ${fmtKES(Math.round(earnings?.averageEarningsPerTripKES ?? 0))}`} />
            </View>

            {/* Fee explainer */}
            <View style={styles.feeBox}>
              <Text style={styles.feeBoxTitle}>Platform Fee: {earnings?.platformFeePercent ?? 0}%</Text>
              <Text style={styles.feeBoxSub}>
                Total fees paid: {fmtKES(earnings?.totalPlatformFeesKES ?? 0)}.
                Net = Gross − Platform Fee.
              </Text>
            </View>

            {/* Section header */}
            {(earnings?.recentEarnings?.length ?? 0) > 0 && (
              <Text style={styles.sectionTitle}>Recent Earnings</Text>
            )}
          </>
        }
        renderItem={({ item }) => <EarningRow entry={item} />}
        ItemSeparatorComponent={() => <View style={styles.divider} />}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>💰</Text>
              <Text style={styles.emptyTitle}>No earnings yet</Text>
              <Text style={styles.emptySub}>Complete your first trip to see earnings here</Text>
            </View>
          ) : null
        }
      />
    </SafeAreaView>
  );
};

// ─── Styles ──────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  header: { backgroundColor: Colors.surface, paddingHorizontal: Spacing.base, paddingVertical: Spacing.md, ...Shadows.xs },
  headerTitle: { ...Typography.h2, color: Colors.textPrimary },

  errorBanner: { backgroundColor: Colors.error + '22', padding: Spacing.md, margin: Spacing.base, borderRadius: BorderRadius.md },
  errorBannerText: { ...Typography.bodySmall, color: Colors.error, textAlign: 'center' },

  metricsGrid: { flexDirection: 'row', paddingHorizontal: Spacing.base, paddingTop: Spacing.sm, gap: Spacing.sm },
  metricCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    borderTopWidth: 3,
    ...Shadows.sm,
  },
  metricValue: { ...Typography.h2, fontWeight: '700', marginBottom: 2 },
  metricLabel: { ...Typography.caption, color: Colors.textSecondary },
  metricSub: { ...Typography.caption, color: Colors.textMuted, marginTop: 2 },

  feeBox: {
    backgroundColor: Colors.infoLight ?? Colors.primary + '11',
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginHorizontal: Spacing.base,
    marginTop: Spacing.md,
  },
  feeBoxTitle: { ...Typography.labelMedium, color: Colors.primary, fontWeight: '700', marginBottom: 4 },
  feeBoxSub: { ...Typography.bodySmall, color: Colors.textSecondary, lineHeight: 18 },

  sectionTitle: { ...Typography.labelLarge, color: Colors.textPrimary, paddingHorizontal: Spacing.base, paddingTop: Spacing.base, paddingBottom: Spacing.sm },

  listContent: { paddingBottom: Spacing['3xl'] },
  divider: { height: 1, backgroundColor: Colors.border, marginHorizontal: Spacing.base },

  entryRow: { flexDirection: 'row', backgroundColor: Colors.surface, paddingHorizontal: Spacing.base, paddingVertical: Spacing.md, justifyContent: 'space-between', alignItems: 'center' },
  entryCode: { ...Typography.labelMedium, color: Colors.textPrimary, fontWeight: '700' },
  entryDate: { ...Typography.caption, color: Colors.textMuted, marginTop: 2 },
  entryAmounts: { alignItems: 'flex-end', gap: 3 },
  entryNet: { ...Typography.labelMedium, color: Colors.success, fontWeight: '700' },
  entryFee: { ...Typography.caption, color: Colors.textMuted },
  payBadge: { borderRadius: BorderRadius.full, paddingHorizontal: Spacing.sm, paddingVertical: 2 },
  payBadgeText: { ...Typography.caption, fontWeight: '700' },

  emptyState: { alignItems: 'center', paddingVertical: 60 },
  emptyIcon: { fontSize: 48, marginBottom: Spacing.base },
  emptyTitle: { ...Typography.h2, color: Colors.textPrimary, marginBottom: Spacing.sm },
  emptySub: { ...Typography.bodyMedium, color: Colors.textMuted, textAlign: 'center', paddingHorizontal: Spacing.xl },
});
