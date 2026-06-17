/**
 * LoadDetailsScreen — Phase 4
 *
 * Displays the full detail of a single load.
 * Contextual action buttons adapt to the current load status:
 *
 *   Published  → Cancel Load
 *   Matched    → Cancel Load
 *   Confirmed  → Track Load | Make Payment
 *   InTransit  → Track Load | Confirm Delivery
 *   Delivered  → Confirm Delivery | Rate Driver
 *   Completed  → (view only)
 *   Cancelled  → (view only)
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '@theme';
import { merchantService } from '@api/merchantService';
import { LoadDetail, LoadStatus } from '@api/types';
import { MerchantStackParamList } from '@navigation/types';

type Props = NativeStackScreenProps<MerchantStackParamList, 'LoadDetails'>;

// ─── Status config ─────────────────────────────────────────────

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

const STATUS_LABELS: Record<LoadStatus, string> = {
  Draft:      'Draft',
  Published:  'Open — Awaiting Drivers',
  Matched:    'Driver Matched',
  Confirmed:  'Confirmed',
  InTransit:  'In Transit 🚛',
  Delivered:  'Delivered',
  Completed:  'Completed ✓',
  Cancelled:  'Cancelled',
  Disputed:   'Disputed',
};

// ─── Sub-components ─────────────────────────────────────────

interface InfoRowProps { label: string; value: string }
const InfoRow: React.FC<InfoRowProps> = ({ label, value }) => (
  <View style={styles.infoRow}>
    <Text style={styles.infoLabel}>{label}</Text>
    <Text style={styles.infoValue}>{value}</Text>
  </View>
);

const Divider = () => <View style={styles.divider} />;

interface SectionCardProps { title: string; children: React.ReactNode }
const SectionCard: React.FC<SectionCardProps> = ({ title, children }) => (
  <View style={styles.card}>
    <Text style={styles.cardTitle}>{title}</Text>
    {children}
  </View>
);

// ─── Main Screen ─────────────────────────────────────────────

export const LoadDetailsScreen: React.FC<Props> = ({ navigation, route }) => {
  const { loadId } = route.params;
  const [load, setLoad] = useState<LoadDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const fetchLoad = useCallback(async () => {
    try {
      const { data } = await merchantService.getLoadById(loadId);
      setLoad(data);
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message ?? 'Could not load details.');
    } finally {
      setLoading(false);
    }
  }, [loadId]);

  useEffect(() => { fetchLoad(); }, [fetchLoad]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchLoad();
    setRefreshing(false);
  };

  const handleCancel = () => {
    const isMatched = load?.status === 'Matched';
    Alert.alert(
      isMatched ? 'Cancel Trip?' : 'Cancel Load?',
      isMatched
        ? `A driver has already accepted this load${load?.driverName ? ' (' + load.driverName + ')' : ''}. Cancelling now will reject the driver and cancel the entire trip. This cannot be undone.`
        : 'Are you sure you want to cancel this load? It will be removed from the marketplace.',
      [
        { text: 'Go Back', style: 'cancel' },
        {
          text: isMatched ? 'Yes, Cancel Trip' : 'Cancel Load',
          style: 'destructive',
          onPress: async () => {
            setCancelling(true);
            try {
              await merchantService.cancelLoad(loadId);
              Alert.alert(
                load?.status === 'Matched' ? 'Trip Cancelled' : 'Load Cancelled',
                load?.status === 'Matched' ? 'The trip has been cancelled and the driver has been notified.' : 'Your load has been cancelled.',
                [
                { text: 'OK', onPress: () => navigation.goBack() },
              ]);
            } catch (err: any) {
              Alert.alert('Error', err?.response?.data?.message ?? 'Cancel failed.');
            } finally {
              setCancelling(false);
            }
          },
        },
      ],
    );
  };

  const handleConfirmDelivery = () => {
    Alert.alert(
      'Confirm Delivery',
      'Confirm that you have received the cargo in good condition?',
      [
        { text: 'Not Yet', style: 'cancel' },
        {
          text: 'Yes, Confirm',
          onPress: async () => {
            setConfirming(true);
            try {
              await merchantService.confirmDelivery(loadId);
              Alert.alert('Delivery Confirmed', 'Thank you! Please rate the driver.', [
                { text: 'OK', onPress: fetchLoad },
              ]);
            } catch (err: any) {
              Alert.alert('Error', err?.response?.data?.message ?? 'Confirmation failed.');
            } finally {
              setConfirming(false);
            }
          },
        },
      ],
    );
  };

  // ── Loading state ──────────────────────────────────────────
  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (!load) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.centered}>
          <Text style={styles.errorText}>Load not found.</Text>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.linkText}>← Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const statusColor = STATUS_COLORS[load.status] ?? Colors.textMuted;
  const canCancel   = ['Published', 'Matched'].includes(load.status);
  const canTrack    = ['Confirmed', 'InTransit', 'Delivered'].includes(load.status);
  // Payment is required at Matched stage — merchant pays to confirm the trip
  const canPay      = load.status === 'Matched' && load.paymentStatus !== 'Paid';
  const canConfirm  = load.status === 'Delivered';
  const canRate     = load.status === 'Delivered' || load.status === 'Completed';
  const isCounterOffer = load.agreedAmountKES != null && load.agreedAmountKES !== load.offerAmountKES;

  return (
    <SafeAreaView style={styles.safe}>
      {/* Top bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.7}>
          <Text style={styles.topBarBack}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.topBarTitle} numberOfLines={1}>Load Details</Text>
        <View style={{ width: 50 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={[Colors.primary]} tintColor={Colors.primary} />}
      >
        {/* ── Status Hero ──────────────────────────────────── */}
        <View style={[styles.statusHero, { borderBottomColor: statusColor }]}>
          <View style={[styles.statusBadge, { backgroundColor: statusColor + '22' }]}>
            <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
            <Text style={[styles.statusTextLg, { color: statusColor }]}>
              {STATUS_LABELS[load.status]}
            </Text>
          </View>
          <Text style={styles.trackingCode}>#{load.trackingCode}</Text>
          <Text style={styles.loadTitle}>{load.title}</Text>
        </View>

        {/* ── Matched: Action Required Banner ─────────────────── */}
        {load.status === 'Matched' && (
          <View style={styles.matchedBanner}>
            <Text style={styles.matchedBannerTitle}>✅  Driver Accepted Your Load</Text>
            {load.driverName && (
              <Text style={styles.matchedBannerDriver}>Driver: {load.driverName}</Text>
            )}
            <View style={styles.matchedPriceRow}>
              {isCounterOffer && (
                <View style={styles.counterOfferBadge}>
                  <Text style={styles.counterOfferBadgeText}>Counter-offer</Text>
                </View>
              )}
              <Text style={styles.matchedPriceValue}>
                KES {(load.agreedAmountKES ?? load.offerAmountKES).toLocaleString()}
              </Text>
              {isCounterOffer && (
                <Text style={styles.matchedOriginalPrice}>
                  (your offer: KES {load.offerAmountKES.toLocaleString()})
                </Text>
              )}
            </View>
            <Text style={styles.matchedBannerNote}>
              Pay now to confirm the trip. The driver will be notified to start once payment is received.
            </Text>
          </View>
        )}

        {/* ── Action Buttons ───────────────────────────────── */}
        {(canCancel || canTrack || canPay || canConfirm || canRate) && (
          <View style={styles.actionsRow}>
            {canTrack && (
              <TouchableOpacity
                style={[styles.actionBtn, styles.actionBtnPrimary]}
                onPress={() => navigation.navigate('TrackLoad', {
                  loadId: load.id,
                  trackingCode: load.trackingCode,
                })}
                activeOpacity={0.85}
              >
                <Text style={styles.actionBtnText}>📍 Track</Text>
              </TouchableOpacity>
            )}
            {canPay && (
              <TouchableOpacity
                style={[styles.actionBtn, styles.actionBtnAccent]}
                onPress={() => navigation.navigate('MakePayment', {
                  loadId: load.id,
                  amountKES: load.agreedAmountKES ?? load.offerAmountKES,
                  phoneNumber: '',
                  routeLabel: `${load.pickupCity} → ${load.deliveryCity}`,
                  trackingCode: load.trackingCode,
                  driverName: load.driverName ?? undefined,
                  isCounterOffer,
                  originalOfferKES: isCounterOffer ? load.offerAmountKES : undefined,
                })}
                activeOpacity={0.85}
              >
                <Text style={styles.actionBtnText}>💳 Pay to Confirm Trip</Text>
              </TouchableOpacity>
            )}
            {canConfirm && (
              <TouchableOpacity
                style={[styles.actionBtn, styles.actionBtnSuccess]}
                onPress={handleConfirmDelivery}
                disabled={confirming}
                activeOpacity={0.85}
              >
                {confirming
                  ? <ActivityIndicator color={Colors.white} size="small" />
                  : <Text style={styles.actionBtnText}>✓ Confirm</Text>
                }
              </TouchableOpacity>
            )}
            {canRate && (
              <TouchableOpacity
                style={[styles.actionBtn, styles.actionBtnWarning]}
                onPress={() => Alert.alert('Rate Driver', 'Rating UI coming in Phase 6.')}
                activeOpacity={0.85}
              >
                <Text style={styles.actionBtnText}>⭐ Rate</Text>
              </TouchableOpacity>
            )}
            {canCancel && (
              <TouchableOpacity
                style={[styles.actionBtn, styles.actionBtnDestructive]}
                onPress={handleCancel}
                disabled={cancelling}
                activeOpacity={0.85}
              >
                {cancelling
                  ? <ActivityIndicator color={Colors.white} size="small" />
                  : <Text style={styles.actionBtnText}>
                      {load.status === 'Matched' ? '✗ Cancel Trip' : '✗ Cancel Load'}
                    </Text>
                }
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* ── Route ─────────────────────────────────────────── */}
        <SectionCard title="🗺️  Route">
          <InfoRow label="Pickup"    value={`${load.pickupCity} — ${load.pickupLocation}`} />
          <Divider />
          <InfoRow label="Delivery"  value={`${load.deliveryCity} — ${load.deliveryLocation}`} />
          {load.distanceKm != null && (<><Divider /><InfoRow label="Distance" value={`${load.distanceKm.toFixed(1)} km`} /></>)}
          <Divider />
          <InfoRow label="Pickup Date" value={new Date(load.pickupDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })} />
        </SectionCard>

        {/* ── Cargo ─────────────────────────────────────────── */}
        <SectionCard title="📦  Cargo">
          <InfoRow label="Description" value={load.description} />
          {load.cargoType && (<><Divider /><InfoRow label="Type" value={load.cargoType} /></>)}
          <Divider />
          <InfoRow label="Weight"    value={`${load.weightTons} tons`} />
          <Divider />
          <InfoRow label="Vehicle"   value={load.requiredVehicleType} />
          {load.isUrgent && (<><Divider /><InfoRow label="Flags" value="🚨 Urgent" /></>)}
          {load.requiresInsurance && (<><Divider /><InfoRow label="" value="🛡️ Insurance Required" /></>)}
        </SectionCard>

        {/* ── Payment ───────────────────────────────────────── */}
        <SectionCard title="💵  Payment">
          <InfoRow label="Offer"    value={`KES ${load.offerAmountKES.toLocaleString()}`} />
          {load.agreedAmountKES && (<><Divider /><InfoRow label="Agreed" value={`KES ${load.agreedAmountKES.toLocaleString()}`} /></>)}
          {load.paymentStatus && (<><Divider /><InfoRow label="Status" value={load.paymentStatus} /></>)}
        </SectionCard>

        {/* ── Driver ─────────────────────────────────────────── */}
        {load.driverName && (
          <SectionCard title="🚛  Driver">
            <InfoRow label="Name"    value={load.driverName} />
            {load.driverPhoneNumber && (<><Divider /><InfoRow label="Phone" value={load.driverPhoneNumber} /></>)}
            {load.driverRating != null && (<><Divider /><InfoRow label="Rating" value={`${load.driverRating.toFixed(1)} ★`} /></>)}
          </SectionCard>
        )}

        {/* ── Timestamps ────────────────────────────────────── */}
        <SectionCard title="🕐  Timeline">
          <InfoRow label="Created"   value={new Date(load.createdAt).toLocaleString('en-GB')} />
          {load.matchedAt    && (<><Divider /><InfoRow label="Matched"   value={new Date(load.matchedAt).toLocaleString('en-GB')} /></>)}
          {load.confirmedAt  && (<><Divider /><InfoRow label="Confirmed" value={new Date(load.confirmedAt).toLocaleString('en-GB')} /></>)}
          {load.inTransitAt  && (<><Divider /><InfoRow label="In Transit" value={new Date(load.inTransitAt).toLocaleString('en-GB')} /></>)}
        </SectionCard>
      </ScrollView>
    </SafeAreaView>
  );
};

// ─── Styles ──────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: Spacing.md },
  errorText: { ...Typography.bodyMedium, color: Colors.textSecondary },
  linkText: { ...Typography.bodyMedium, color: Colors.primary, textDecorationLine: 'underline' },

  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.surface,
    ...Shadows.xs,
  },
  topBarBack: { ...Typography.bodyMedium, color: Colors.primary, fontWeight: '600', width: 50 },
  topBarTitle: { ...Typography.h3 ?? Typography.h2, color: Colors.textPrimary, flex: 1, textAlign: 'center', fontSize: 16 },

  content: { padding: Spacing.base, paddingBottom: 40 },

  // Matched action banner
  matchedBanner: {
    backgroundColor: '#F3E8FF',
    borderRadius: BorderRadius.md,
    padding: Spacing.base,
    marginHorizontal: Spacing.base,
    marginBottom: Spacing.sm,
    borderLeftWidth: 4,
    borderLeftColor: '#9333EA',
  },
  matchedBannerTitle:  { ...Typography.labelLarge, color: '#6B21A8', fontWeight: '700', marginBottom: 4 },
  matchedBannerDriver: { ...Typography.bodySmall, color: '#4B5563', marginBottom: 6 },
  matchedPriceRow:     { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' },
  matchedPriceValue:   { ...Typography.h3, color: '#1C1E21', fontWeight: '800' },
  matchedOriginalPrice:{ ...Typography.caption, color: '#6B7280' },
  matchedBannerNote:   { ...Typography.bodySmall, color: '#4B5563', lineHeight: 20 },
  counterOfferBadge: {
    backgroundColor: '#FEF3C7', borderRadius: BorderRadius.full,
    paddingHorizontal: 8, paddingVertical: 2,
    borderWidth: 1, borderColor: '#F59E0B',
  },
  counterOfferBadgeText: { ...Typography.caption, color: '#92400E', fontWeight: '700' },

  statusHero: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.base,
    marginBottom: Spacing.md,
    alignItems: 'center',
    borderBottomWidth: 4,
    ...Shadows.card,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 5,
    borderRadius: BorderRadius.full,
    gap: 6,
    marginBottom: Spacing.sm,
  },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusTextLg: { fontWeight: '700', fontSize: 13 },
  trackingCode: { ...Typography.caption, color: Colors.textMuted, marginBottom: 4 },
  loadTitle: { ...Typography.h3 ?? Typography.h2, color: Colors.textPrimary, textAlign: 'center', fontSize: 17 },

  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  actionBtn: {
    flex: 1,
    minWidth: 80,
    height: 46,
    borderRadius: BorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadows.button,
  },
  actionBtnPrimary:     { backgroundColor: Colors.primary },
  actionBtnAccent:      { backgroundColor: Colors.accent },
  actionBtnSuccess:     { backgroundColor: Colors.success },
  actionBtnWarning:     { backgroundColor: Colors.warning },
  actionBtnDestructive: { backgroundColor: Colors.error },
  actionBtnText: { ...Typography.labelMedium, color: Colors.white, fontSize: 13 },

  card: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.base,
    marginBottom: Spacing.md,
    ...Shadows.card,
  },
  cardTitle: {
    ...Typography.labelMedium,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    fontSize: 11,
    marginBottom: Spacing.md,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
    gap: Spacing.md,
  },
  infoLabel: { ...Typography.bodySmall, color: Colors.textMuted, width: 80 },
  infoValue: { ...Typography.bodyMedium, color: Colors.textPrimary, flex: 1, textAlign: 'right', fontWeight: '500' },
  divider: { height: 1, backgroundColor: Colors.borderLight },
});
