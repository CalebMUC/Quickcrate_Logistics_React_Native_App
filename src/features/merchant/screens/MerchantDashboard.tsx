/**
 * MerchantDashboard — Live
 *
 * Flow awareness:
 *   Published  → waiting for driver to accept
 *   Matched    → driver accepted (possibly counter-offered) → merchant must PAY to confirm
 *   Confirmed  → payment done, driver starts trip
 *   InTransit  → trip underway, merchant can track
 *   Delivered  → driver marked delivered, merchant must confirm
 *   Completed  → merchant confirmed delivery, can rate driver
 *
 * Payment note:
 *   When a driver accepts and proposes a counter-offer, agreedAmountKES ≠ offerAmountKES.
 *   The merchant reviews the agreed price and pays via M-Pesa STK push.
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '@theme';
import { useAuthStore } from '@store/authStore';
import { merchantService } from '@api/merchantService';
import { LoadSummary, MerchantAnalytics } from '@api/types';
import { MerchantStackParamList } from '@navigation/types';

type MerchantNav = NativeStackNavigationProp<MerchantStackParamList>;

// ─── Status colours ───────────────────────────────────────────

const STATUS_COLOR: Record<string, string> = {
  Draft:     '#546E7A',
  Published: '#0277BD',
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
  value: string | number;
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

// ─── Action Required Card (Matched loads) ────────────────────

const ActionCard: React.FC<{
  load: LoadSummary;
  onPress: () => void;
}> = ({ load, onPress }) => {
  const isCounterOffer =
    load.agreedAmountKES != null && load.agreedAmountKES !== load.offerAmountKES;
  const payAmount = load.agreedAmountKES ?? load.offerAmountKES;

  return (
    <View style={styles.actionCard}>
      {/* Purple "action needed" accent */}
      <View style={styles.actionCardAccent} />

      <View style={styles.actionCardBody}>
        <View style={styles.actionCardHeader}>
          <Text style={styles.actionCardTitle} numberOfLines={1}>
            {load.pickupCity} → {load.deliveryCity}
          </Text>
          <Text style={styles.actionCardCode}>#{load.trackingCode}</Text>
        </View>

        {/* Driver info */}
        {load.driverName && (
          <Text style={styles.actionCardDriver}>
            🚛  Driver: {load.driverName}
          </Text>
        )}

        {/* Price row — highlight counter-offer */}
        <View style={styles.priceRow}>
          {isCounterOffer ? (
            <>
              <View style={styles.counterOfferBadge}>
                <Text style={styles.counterOfferBadgeText}>Counter-offer</Text>
              </View>
              <View style={styles.priceDetails}>
                <Text style={styles.priceStrike}>
                  KES {load.offerAmountKES.toLocaleString()}
                </Text>
                <Text style={styles.priceAgreed}>
                  KES {payAmount.toLocaleString()}
                </Text>
              </View>
            </>
          ) : (
            <Text style={styles.priceAgreed}>
              KES {payAmount.toLocaleString()}
            </Text>
          )}
        </View>

        {isCounterOffer && (
          <Text style={styles.counterOfferNote}>
            The driver proposed a different price. Review details before paying.
          </Text>
        )}

        <TouchableOpacity style={styles.payNowBtn} onPress={onPress} activeOpacity={0.85}>
          <Text style={styles.payNowBtnText}>💳  Review & Pay</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

// ─── Recent Load Row ─────────────────────────────────────────

const LoadRow: React.FC<{
  load: LoadSummary;
  onPress: () => void;
  onAction?: () => void;
  actionLabel?: string;
  actionColor?: string;
}> = ({ load, onPress, onAction, actionLabel, actionColor }) => {
  const color = STATUS_COLOR[load.status] ?? Colors.textMuted;
  return (
    <TouchableOpacity style={styles.loadRow} onPress={onPress} activeOpacity={0.75}>
      <View style={[styles.loadDot, { backgroundColor: color }]} />
      <View style={styles.loadRowInfo}>
        <Text style={styles.loadRoute} numberOfLines={1}>
          {load.pickupCity} → {load.deliveryCity}
        </Text>
        <Text style={styles.loadMeta}>
          #{load.trackingCode} · KES {(load.agreedAmountKES ?? load.offerAmountKES).toLocaleString()}
        </Text>
      </View>
      <View style={styles.loadRowRight}>
        <View style={[styles.loadBadge, { backgroundColor: color + '1A' }]}>
          <Text style={[styles.loadBadgeText, { color }]}>{load.status}</Text>
        </View>
        {onAction && actionLabel && (
          <TouchableOpacity
            style={[styles.loadActionBtn, { backgroundColor: actionColor ?? Colors.primary }]}
            onPress={onAction}
            activeOpacity={0.8}
          >
            <Text style={styles.loadActionBtnText}>{actionLabel}</Text>
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );
};

// ─── Quick Action Tile ────────────────────────────────────────

const ActionTile: React.FC<{
  icon: string;
  label: string;
  accent: string;
  onPress: () => void;
}> = ({ icon, label, accent, onPress }) => (
  <TouchableOpacity style={[styles.tile, { borderColor: accent + '33' }]} onPress={onPress} activeOpacity={0.75}>
    <View style={[styles.tileIcon, { backgroundColor: accent + '18' }]}>
      <Text style={styles.tileEmoji}>{icon}</Text>
    </View>
    <Text style={styles.tileLabel}>{label}</Text>
  </TouchableOpacity>
);

// ─── Main Screen ─────────────────────────────────────────────

export const MerchantDashboard: React.FC = () => {
  const { user } = useAuthStore();
  const navigation = useNavigation<MerchantNav>();

  const firstName = user?.fullName?.split(' ')[0] ?? 'Merchant';
  const initials  = user?.fullName
    ?.split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase() ?? 'M';

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const [analytics,    setAnalytics]    = useState<MerchantAnalytics | null>(null);
  const [recentLoads,  setRecentLoads]  = useState<LoadSummary[]>([]);
  const [matchedLoads, setMatchedLoads] = useState<LoadSummary[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [refreshing,   setRefreshing]   = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [analyticsRes, recentRes, matchedRes] = await Promise.allSettled([
        merchantService.getAnalytics(),
        merchantService.getLoads(1, 5),
        merchantService.getLoads(1, 10, 'Matched' as any),
      ]);

      if (analyticsRes.status === 'fulfilled') setAnalytics(analyticsRes.value.data);
      if (recentRes.status === 'fulfilled')    setRecentLoads(recentRes.value.data.items ?? []);
      if (matchedRes.status === 'fulfilled')   setMatchedLoads(matchedRes.value.data.items ?? []);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  const onRefresh = () => { setRefreshing(true); fetchData(); };

  // Derive per-status action for load rows
  const getLoadAction = (load: LoadSummary): { label: string; color: string; onAction: () => void } | null => {
    switch (load.status) {
      case 'Matched':
        return {
          label: 'Pay',
          color: '#9333EA',
          onAction: () => navigation.navigate('LoadDetails', { loadId: load.id }),
        };
      case 'InTransit':
        return {
          label: 'Track',
          color: Colors.primary,
          onAction: () => navigation.navigate('TrackLoad', { loadId: load.id, trackingCode: load.trackingCode }),
        };
      case 'Delivered':
        return {
          label: 'Confirm',
          color: Colors.success,
          onAction: () => navigation.navigate('LoadDetails', { loadId: load.id }),
        };
      case 'Completed':
        return {
          label: 'Rate',
          color: Colors.accentMedium,
          onAction: () => navigation.navigate('LoadDetails', { loadId: load.id }),
        };
      default:
        return null;
    }
  };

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
          <View>
            <Text style={styles.greeting}>{greeting} 👋</Text>
            <Text style={styles.name}>{firstName}</Text>
            {user?.businessName && (
              <Text style={styles.business}>{user.businessName}</Text>
            )}
          </View>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
        </View>

        {/* ── Stats Row ──────────────────────────────────────── */}
        <View style={styles.statsRow}>
          <StatCard label="Active" value={analytics?.activeLoads ?? '—'} accent={Colors.primary} loading={loading} />
          <StatCard label="Completed" value={analytics?.completedLoads ?? '—'} accent={Colors.success} loading={loading} />
          <StatCard
            label="This Month"
            value={analytics ? `KES ${(analytics.thisMonthSpentKES ?? 0).toLocaleString()}` : '—'}
            accent={Colors.accentMedium}
            loading={loading}
          />
        </View>

        {/* ── Action Required: Matched Loads ─────────────────── */}
        {!loading && matchedLoads.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.alertTitleRow}>
                <View style={styles.alertDot} />
                <Text style={styles.alertTitle}>Action Required</Text>
              </View>
              <Text style={styles.alertSubtitle}>{matchedLoads.length} load{matchedLoads.length > 1 ? 's' : ''} awaiting payment</Text>
            </View>

            {/* How it works explainer (shown once when there are matched loads) */}
            <View style={styles.flowCard}>
              <Text style={styles.flowTitle}>How the payment flow works</Text>
              <View style={styles.flowSteps}>
                {[
                  { icon: '✅', text: 'Driver accepted your load' },
                  { icon: '💬', text: 'Driver may have proposed a different price (counter-offer)' },
                  { icon: '💳', text: 'You pay via M-Pesa to confirm the trip' },
                  { icon: '🚛', text: 'Driver is notified and starts the trip' },
                ].map((step, i) => (
                  <View key={i} style={styles.flowStep}>
                    <Text style={styles.flowStepIcon}>{step.icon}</Text>
                    <Text style={styles.flowStepText}>{step.text}</Text>
                  </View>
                ))}
              </View>
            </View>

            {matchedLoads.map(load => (
              <ActionCard
                key={load.id}
                load={load}
                onPress={() => navigation.navigate('LoadDetails', { loadId: load.id })}
              />
            ))}
          </View>
        )}

        {/* ── Quick Actions ────────────────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.tilesGrid}>
            <ActionTile
              icon="📦"
              label="New Load"
              accent={Colors.primary}
              onPress={() => navigation.navigate('MerchantTabs', { screen: 'CreateLoad' } as any)}
            />
            <ActionTile
              icon="📋"
              label="My Loads"
              accent={Colors.accentMedium}
              onPress={() => navigation.navigate('MerchantTabs', { screen: 'Loads' } as any)}
            />
            <ActionTile
              icon="📍"
              label="Track"
              accent={Colors.info}
              onPress={() => navigation.navigate('MerchantTabs', { screen: 'Loads' } as any)}
            />
            <ActionTile
              icon="🔔"
              label="Alerts"
              accent="#9333EA"
              onPress={() => navigation.navigate('MerchantTabs', { screen: 'Notifications' } as any)}
            />
          </View>
        </View>

        {/* ── Recent Shipments ─────────────────────────────────── */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Shipments</Text>
            {recentLoads.length > 0 && (
              <TouchableOpacity onPress={() => navigation.navigate('MerchantTabs', { screen: 'Loads' } as any)}>
                <Text style={styles.seeAll}>See all →</Text>
              </TouchableOpacity>
            )}
          </View>

          {loading ? (
            <View style={styles.loadingCard}>
              <ActivityIndicator color={Colors.primary} />
            </View>
          ) : recentLoads.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyIcon}>📦</Text>
              <Text style={styles.emptyTitle}>No shipments yet</Text>
              <Text style={styles.emptySubtitle}>Create your first load to get started</Text>
              <TouchableOpacity
                style={styles.emptyBtn}
                onPress={() => navigation.navigate('MerchantTabs', { screen: 'CreateLoad' } as any)}
                activeOpacity={0.85}
              >
                <Text style={styles.emptyBtnText}>Create Load →</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.loadsCard}>
              {recentLoads.map((load, idx) => {
                const action = getLoadAction(load);
                return (
                  <React.Fragment key={load.id}>
                    <LoadRow
                      load={load}
                      onPress={() => navigation.navigate('LoadDetails', { loadId: load.id })}
                      onAction={action?.onAction}
                      actionLabel={action?.label}
                      actionColor={action?.color}
                    />
                    {idx < recentLoads.length - 1 && <View style={styles.divider} />}
                  </React.Fragment>
                );
              })}
            </View>
          )}
        </View>

        {/* ── Total Spending Summary ────────────────────────────── */}
        {analytics && analytics.totalSpentKES > 0 && (
          <View style={styles.section}>
            <View style={styles.spendingCard}>
              <View>
                <Text style={styles.spendingLabel}>Total Spent</Text>
                <Text style={styles.spendingValue}>
                  KES {analytics.totalSpentKES.toLocaleString()}
                </Text>
              </View>
              <View style={styles.spendingRight}>
                <Text style={styles.spendingAvgLabel}>Avg per load</Text>
                <Text style={styles.spendingAvgValue}>
                  KES {(analytics.averageLoadCostKES ?? 0).toLocaleString()}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* ── Verification Banner ──────────────────────────────── */}
        {user?.verificationStatus === 'Pending' && (
          <View style={styles.section}>
            <View style={styles.verificationBanner}>
              <Text style={styles.verificationIcon}>⚠️</Text>
              <View>
                <Text style={styles.verificationTitle}>Account Pending Verification</Text>
                <Text style={styles.verificationSubtitle}>
                  Your account is under review. You will be notified once approved.
                </Text>
              </View>
            </View>
          </View>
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
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: Colors.white,
    paddingHorizontal: Spacing.base, paddingTop: Spacing.base, paddingBottom: Spacing.md,
    ...Shadows.xs,
  },
  greeting: { ...Typography.bodySmall, color: Colors.textSecondary },
  name:     { ...Typography.h2, color: Colors.textPrimary },
  business: { ...Typography.caption, color: Colors.textMuted, marginTop: 1 },
  avatar: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center',
  },
  avatarText: { ...Typography.labelLarge, color: Colors.white, fontWeight: '700' },

  // Stats
  statsRow: {
    flexDirection: 'row', paddingHorizontal: Spacing.base,
    paddingTop: Spacing.base, paddingBottom: Spacing.sm, gap: Spacing.sm,
  },
  statCard: {
    flex: 1, backgroundColor: Colors.white, borderRadius: BorderRadius.md,
    padding: Spacing.md, alignItems: 'center', borderTopWidth: 3,
    minHeight: 72, justifyContent: 'center', ...Shadows.sm,
  },
  statValue: { ...Typography.h3, marginBottom: 2, textAlign: 'center' },
  statLabel: { ...Typography.caption, color: Colors.textSecondary, textAlign: 'center' },

  // Section
  section:       { paddingHorizontal: Spacing.base, marginTop: Spacing.base },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.sm },
  sectionTitle:  { ...Typography.labelLarge, color: Colors.textPrimary, marginBottom: Spacing.sm },
  seeAll:        { ...Typography.labelSmall, color: Colors.primary },

  // Alert header
  alertTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  alertDot:      { width: 9, height: 9, borderRadius: 5, backgroundColor: '#9333EA' },
  alertTitle:    { ...Typography.labelLarge, color: '#9333EA' },
  alertSubtitle: { ...Typography.caption, color: Colors.textSecondary },

  // Flow explainer card
  flowCard: {
    backgroundColor: '#F3E8FF',
    borderRadius: BorderRadius.md,
    padding: Spacing.base,
    marginBottom: Spacing.sm,
    borderLeftWidth: 3,
    borderLeftColor: '#9333EA',
  },
  flowTitle:    { ...Typography.labelMedium, color: '#6B21A8', marginBottom: Spacing.sm },
  flowSteps:    { gap: 6 },
  flowStep:     { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  flowStepIcon: { fontSize: 14, width: 20 },
  flowStepText: { ...Typography.bodySmall, color: '#4B5563', flex: 1 },

  // Action card
  actionCard: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
    flexDirection: 'row',
    overflow: 'hidden',
    ...Shadows.sm,
  },
  actionCardAccent: { width: 4, backgroundColor: '#9333EA' },
  actionCardBody:   { flex: 1, padding: Spacing.base },
  actionCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  actionCardTitle:  { ...Typography.labelMedium, color: Colors.textPrimary, flex: 1, marginRight: 8 },
  actionCardCode:   { ...Typography.caption, color: Colors.textSecondary },
  actionCardDriver: { ...Typography.bodySmall, color: Colors.textSecondary, marginBottom: 8 },

  priceRow:    { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  priceDetails:{ flexDirection: 'row', alignItems: 'center', gap: 8 },
  priceStrike: { ...Typography.bodySmall, color: Colors.textMuted, textDecorationLine: 'line-through' },
  priceAgreed: { ...Typography.labelLarge, color: Colors.textPrimary, fontWeight: '700' },

  counterOfferBadge: {
    backgroundColor: '#FEF3C7', borderRadius: BorderRadius.full,
    paddingHorizontal: 8, paddingVertical: 2,
    borderWidth: 1, borderColor: '#F59E0B',
  },
  counterOfferBadgeText: { ...Typography.caption, color: '#92400E', fontWeight: '700' },
  counterOfferNote:      { ...Typography.caption, color: '#92400E', marginBottom: 8 },

  payNowBtn: {
    backgroundColor: '#9333EA', borderRadius: BorderRadius.sm,
    paddingVertical: 10, alignItems: 'center', marginTop: 4, ...Shadows.button,
  },
  payNowBtnText: { ...Typography.labelMedium, color: Colors.white, fontWeight: '700' },

  // Quick action tiles
  tilesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  tile: {
    width: '47.5%', backgroundColor: Colors.white,
    borderRadius: BorderRadius.md, padding: Spacing.base,
    alignItems: 'center', borderWidth: 1.5, gap: Spacing.sm, ...Shadows.sm,
  },
  tileIcon:  { width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center' },
  tileEmoji: { fontSize: 22 },
  tileLabel: { ...Typography.labelMedium, color: Colors.textPrimary, textAlign: 'center' },

  // Loads list card
  loadsCard:   { backgroundColor: Colors.white, borderRadius: BorderRadius.md, ...Shadows.sm, overflow: 'hidden' },
  loadRow:     { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.base, paddingVertical: 12, gap: Spacing.sm },
  loadDot:     { width: 9, height: 9, borderRadius: 5 },
  loadRowInfo: { flex: 1 },
  loadRoute:   { ...Typography.bodyMedium, color: Colors.textPrimary, fontWeight: '600' },
  loadMeta:    { ...Typography.caption, color: Colors.textMuted, marginTop: 2 },
  loadRowRight:    { alignItems: 'flex-end', gap: 4 },
  loadBadge:       { borderRadius: BorderRadius.full, paddingHorizontal: 8, paddingVertical: 2 },
  loadBadgeText:   { ...Typography.caption, fontWeight: '700' },
  loadActionBtn:   { borderRadius: BorderRadius.full, paddingHorizontal: 10, paddingVertical: 4 },
  loadActionBtnText: { ...Typography.caption, color: Colors.white, fontWeight: '700' },
  divider:     { height: 1, backgroundColor: Colors.border, marginLeft: Spacing.base },

  // Empty
  loadingCard: { backgroundColor: Colors.white, borderRadius: BorderRadius.md, padding: Spacing.xl, alignItems: 'center', ...Shadows.sm },
  emptyCard:   { backgroundColor: Colors.white, borderRadius: BorderRadius.md, padding: Spacing.xl, alignItems: 'center', ...Shadows.sm },
  emptyIcon:   { fontSize: 36, marginBottom: Spacing.sm },
  emptyTitle:  { ...Typography.labelLarge, color: Colors.textPrimary, marginBottom: 4 },
  emptySubtitle: { ...Typography.bodySmall, color: Colors.textSecondary, textAlign: 'center', marginBottom: Spacing.base },
  emptyBtn:    { backgroundColor: Colors.primary, borderRadius: BorderRadius.full, paddingVertical: 10, paddingHorizontal: Spacing.xl },
  emptyBtnText:{ ...Typography.labelMedium, color: Colors.white, fontWeight: '700' },

  // Spending summary
  spendingCard: {
    backgroundColor: Colors.primaryPale, borderRadius: BorderRadius.md,
    padding: Spacing.base, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  spendingLabel:    { ...Typography.caption, color: Colors.primary },
  spendingValue:    { ...Typography.h2, color: Colors.primary, fontWeight: '800' },
  spendingRight:    { alignItems: 'flex-end' },
  spendingAvgLabel: { ...Typography.caption, color: Colors.primary },
  spendingAvgValue: { ...Typography.labelLarge, color: Colors.primary, fontWeight: '700' },

  // Verification
  verificationBanner: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    backgroundColor: Colors.warningLight, borderRadius: BorderRadius.md,
    padding: Spacing.base, borderLeftWidth: 4, borderLeftColor: Colors.warning,
  },
  verificationIcon:     { fontSize: 24 },
  verificationTitle:    { ...Typography.labelMedium, color: Colors.warning, fontWeight: '700' },
  verificationSubtitle: { ...Typography.bodySmall, color: Colors.textSecondary, marginTop: 3 },
});
