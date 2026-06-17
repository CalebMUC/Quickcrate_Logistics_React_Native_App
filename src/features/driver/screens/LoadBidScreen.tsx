/**
 * LoadBidScreen — Phase 5
 *
 * Full detail view of an available load, with an Accept button.
 * The driver reviews the load before accepting.
 *
 * Route param: { loadId: string }
 * On accept: POST /driver/loads/accept → navigate to MyTrips tab.
 */

import React, { useCallback, useEffect, useState } from 'react';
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
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '@theme';
import { driverService } from '@api/driverService';
import { AvailableLoad, Truck } from '@api/types';
import { DriverStackParamList } from '@navigation/types';

type Props = NativeStackScreenProps<DriverStackParamList, 'LoadBid'>;

// ─── Info Row ─────────────────────────────────────────────────

const InfoRow: React.FC<{ label: string; value: string; accent?: boolean }> = ({ label, value, accent }) => (
  <View style={styles.infoRow}>
    <Text style={styles.infoLabel}>{label}</Text>
    <Text style={[styles.infoValue, accent && { color: Colors.success, fontWeight: '700' }]}>{value}</Text>
  </View>
);

// ─── Section Card ─────────────────────────────────────────────

const SectionCard: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <View style={styles.sectionCard}>
    <Text style={styles.sectionTitle}>{title}</Text>
    {children}
  </View>
);

// ─── Main Screen ─────────────────────────────────────────────

export const LoadBidScreen: React.FC<Props> = ({ navigation, route }) => {
  const { loadId } = route.params;

  // Available loads are fetched as a list; we find ours by id.
  // If the backend later exposes GET /driver/loads/:id this can be simplified.
  const [load, setLoad]               = useState<AvailableLoad | null>(null);
  const [truck, setTruck]             = useState<Truck | null>(null);
  const [loading, setLoading]         = useState(true);
  const [refreshing, setRefreshing]   = useState(false);
  const [accepting, setAccepting]     = useState(false);
  const [bidModalVisible, setBidModalVisible] = useState(false);
  const [counterOffer, setCounterOffer]       = useState('');
  const [notes, setNotes]                     = useState('');

  const fetchLoad = useCallback(async () => {
    try {
      const [loadsRes, trucksRes] = await Promise.all([
        driverService.getAvailableLoads(1, 50),
        driverService.getTrucks(),
      ]);
      const found = (loadsRes.data.items ?? []).find(l => l.id === loadId) ?? null;
      setLoad(found);
      const trucksData = trucksRes.data as any;
      const trucksList: Truck[] = Array.isArray(trucksData)
        ? trucksData
        : (trucksData?.trucks ?? []);
      // Prefer a truck matching the required vehicle type, otherwise first available
      const match = trucksList.find(t => t.vehicleType === found?.requiredVehicleType)
        ?? trucksList.find(t => t.isAvailable)
        ?? trucksList[0]
        ?? null;
      setTruck(match);
    } catch {
      Alert.alert('Error', 'Could not load details. Please go back and try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [loadId]);

  useEffect(() => { fetchLoad(); }, [fetchLoad]);
  const onRefresh = () => { setRefreshing(true); fetchLoad(); };

  const handleAccept = () => {
    if (!load) return;
    if (!truck) {
      Alert.alert('No Truck Registered', 'You must register a truck before accepting loads.');
      return;
    }
    setCounterOffer('');
    setNotes('');
    setBidModalVisible(true);
  };

  const handleSubmitBid = async () => {
    if (!load || !truck) return;
    const counterAmountKES = counterOffer.trim()
      ? parseFloat(counterOffer.trim())
      : 0;
    if (counterOffer.trim() && (isNaN(counterAmountKES) || counterAmountKES < 0)) {
      Alert.alert('Invalid Amount', 'Please enter a valid counter offer amount.');
      return;
    }
    setAccepting(true);
    setBidModalVisible(false);
    try {
      const payload = {
        loadId,
        truckId: truck.id,
        counterOfferAmountKES: counterAmountKES,
        notes: notes.trim() || undefined,
      };
      console.log('[AcceptLoad] Payload:', JSON.stringify(payload, null, 2));
      await driverService.acceptLoad(payload);
      Alert.alert(
        'Load Accepted! 🎉',
        'The load has been assigned to you. Find it in My Trips.',
        [{ text: 'Go to Trips', onPress: () => navigation.navigate('DriverTabs', { screen: 'MyTrips' } as any) }],
      );
    } catch (err: any) {
      Alert.alert('Failed', err?.response?.data?.message ?? 'Could not accept load. It may have been taken.');
    } finally {
      setAccepting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      {/* Top bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backBtn}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Load Details</Text>
        <View style={{ width: 60 }} />
      </View>

      {loading ? (
        <View style={styles.centered}><ActivityIndicator size="large" color={Colors.primary} /></View>
      ) : !load ? (
        <View style={styles.centered}>
          <Text style={styles.notFoundIcon}>⚠️</Text>
          <Text style={styles.notFoundText}>Load no longer available</Text>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.goBack}>
            <Text style={styles.goBackText}>← Go Back</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <ScrollView
            contentContainerStyle={styles.content}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
            showsVerticalScrollIndicator={false}
          >
            {/* Hero */}
            <View style={styles.hero}>
              <Text style={styles.heroAmount}>KES {(load.offerAmountKES ?? 0).toLocaleString()}</Text>
              <Text style={styles.heroRoute}>{load.pickupCity} → {load.deliveryCity}</Text>
              <Text style={styles.heroTitle}>{load.title}</Text>

              <View style={styles.heroChips}>
                <View style={styles.chip}><Text style={styles.chipText}>🚛 {load.requiredVehicleType}</Text></View>
                <View style={styles.chip}><Text style={styles.chipText}>⚖️ {load.weightTons}t</Text></View>
                <View style={styles.chip}><Text style={styles.chipText}>📏 {load.distanceKm} km</Text></View>
              </View>
            </View>

            {/* Route */}
            <SectionCard title="Pickup & Delivery">
              <InfoRow label="Pickup" value={load.pickupAddress} />
              <InfoRow label="Pickup City" value={load.pickupCity} />
              <InfoRow label="Delivery" value={load.deliveryAddress} />
              <InfoRow label="Delivery City" value={load.deliveryCity} />
              <InfoRow label="Pickup Date" value={new Date(load.pickupDate).toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })} />
            </SectionCard>

            {/* Cargo */}
            <SectionCard title="Cargo Details">
              <InfoRow label="Description" value={load.cargoDescription} />
              <InfoRow label="Vehicle Type" value={load.requiredVehicleType} />
              <InfoRow label="Weight" value={`${load.weightTons} tons`} />
              <InfoRow label="Distance" value={`${load.distanceKm} km`} />
            </SectionCard>

            {/* Merchant */}
            <SectionCard title="Posted By">
              <InfoRow label="Merchant" value={load.merchantName} />
            </SectionCard>

            {/* Offer */}
            <SectionCard title="Offer">
              <InfoRow label="Offered Amount" value={`KES ${(load.offerAmountKES ?? 0).toLocaleString()}`} accent />
              <InfoRow label="Est. per km" value={`KES ${Math.round((load.offerAmountKES ?? 0) / Math.max(load.distanceKm ?? 1, 1)).toLocaleString()}/km`} />
            </SectionCard>

            <View style={{ height: 100 }} />
          </ScrollView>

          {/* Sticky accept button */}
          <View style={styles.acceptBar}>
            <TouchableOpacity
              style={[styles.acceptBtn, accepting && styles.acceptBtnDisabled]}
              onPress={handleAccept}
              disabled={accepting}
              activeOpacity={0.85}
            >
              {accepting
                ? <ActivityIndicator color={Colors.white} />
                : <Text style={styles.acceptBtnText}>Accept This Load →</Text>
              }
            </TouchableOpacity>
          </View>
        </>
      )}

      {/* ── Accept / Bid Modal ───────────────────────────── */}
      <Modal
        visible={bidModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setBidModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={modal.overlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={modal.sheet}>
            <Text style={modal.title}>Accept Load</Text>
            <Text style={modal.subtitle}>
              {load?.pickupCity} → {load?.deliveryCity}
              {'\n'}Merchant offer: <Text style={modal.offerHighlight}>KES {(load?.offerAmountKES ?? 0).toLocaleString()}</Text>
            </Text>

            <Text style={modal.label}>Counter Offer (KES)</Text>
            <TextInput
              style={modal.input}
              placeholder={`Leave blank to accept KES ${(load?.offerAmountKES ?? 0).toLocaleString()}`}
              placeholderTextColor={Colors.textMuted}
              keyboardType="numeric"
              value={counterOffer}
              onChangeText={setCounterOffer}
            />

            <Text style={modal.label}>Notes (optional)</Text>
            <TextInput
              style={[modal.input, modal.textarea]}
              placeholder="Any notes for the merchant…"
              placeholderTextColor={Colors.textMuted}
              value={notes}
              onChangeText={setNotes}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />

            <Text style={modal.truckInfo}>
              🚛 {truck?.make} {truck?.model} — {truck?.plateNumber}
            </Text>

            <View style={modal.btnRow}>
              <TouchableOpacity
                style={[modal.btn, modal.btnCancel]}
                onPress={() => setBidModalVisible(false)}
                activeOpacity={0.7}
              >
                <Text style={modal.btnCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[modal.btn, modal.btnAccept]}
                onPress={handleSubmitBid}
                activeOpacity={0.85}
              >
                <Text style={modal.btnAcceptText}>Confirm Accept →</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
};

// ─── Styles ──────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: Spacing.xl },

  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: Colors.surface, paddingHorizontal: Spacing.base, paddingVertical: Spacing.md, ...Shadows.xs },
  backBtn: { ...Typography.bodyMedium, color: Colors.primary, fontWeight: '600', width: 60 },
  topBarTitle: { ...Typography.labelLarge, color: Colors.textPrimary, flex: 1, textAlign: 'center' },

  content: { paddingBottom: 24 },

  hero: { backgroundColor: Colors.primary, padding: Spacing.xl, alignItems: 'center', ...Shadows.card },
  heroAmount: { fontSize: 34, fontWeight: '800', color: Colors.white, marginBottom: 4 },
  heroRoute: { ...Typography.bodyMedium, color: Colors.white + 'CC', marginBottom: 4 },
  heroTitle: { ...Typography.labelLarge, color: Colors.white, marginBottom: Spacing.md, textAlign: 'center' },
  heroChips: { flexDirection: 'row', gap: Spacing.sm },
  chip: { backgroundColor: Colors.white + '22', borderRadius: BorderRadius.full, paddingHorizontal: Spacing.sm, paddingVertical: 4 },
  chipText: { ...Typography.caption, color: Colors.white, fontWeight: '700' },

  sectionCard: { backgroundColor: Colors.surface, marginHorizontal: Spacing.base, marginTop: Spacing.sm, borderRadius: BorderRadius.lg, padding: Spacing.base, ...Shadows.xs },
  sectionTitle: { ...Typography.caption, color: Colors.textMuted, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: Spacing.sm },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: Spacing.xs, gap: Spacing.md },
  infoLabel: { ...Typography.bodySmall, color: Colors.textMuted, flex: 0.4 },
  infoValue: { ...Typography.bodySmall, color: Colors.textPrimary, flex: 0.6, textAlign: 'right' },

  acceptBar: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: Colors.surface, padding: Spacing.base, borderTopWidth: 1, borderTopColor: Colors.border, ...Shadows.lg },
  acceptBtn: { height: 56, backgroundColor: Colors.success, borderRadius: BorderRadius.md, justifyContent: 'center', alignItems: 'center', ...Shadows.button },
  acceptBtnDisabled: { opacity: 0.6 },
  acceptBtnText: { ...Typography.labelLarge, color: Colors.white, fontWeight: '800' },

  notFoundIcon: { fontSize: 48, marginBottom: Spacing.base },
  notFoundText: { ...Typography.h2, color: Colors.textPrimary, textAlign: 'center', marginBottom: Spacing.xl },
  goBack: { backgroundColor: Colors.primary, borderRadius: BorderRadius.md, paddingVertical: Spacing.md, paddingHorizontal: Spacing.xl },
  goBackText: { ...Typography.labelMedium, color: Colors.white },
});

// ─── Modal Styles ─────────────────────────────────────────────

const modal = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: '#00000088', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    padding: Spacing.xl,
    paddingBottom: Spacing['2xl'],
    ...Shadows.lg,
  },
  title: { ...Typography.h2, color: Colors.textPrimary, marginBottom: Spacing.xs },
  subtitle: { ...Typography.bodySmall, color: Colors.textSecondary, marginBottom: Spacing.lg, lineHeight: 20 },
  offerHighlight: { color: Colors.success, fontWeight: '700' },
  label: { ...Typography.labelMedium, color: Colors.textPrimary, marginBottom: Spacing.xs, marginTop: Spacing.md },
  input: {
    height: 50, borderWidth: 1.5, borderColor: Colors.border,
    borderRadius: BorderRadius.md, paddingHorizontal: Spacing.md,
    ...Typography.bodyMedium, color: Colors.textPrimary, backgroundColor: Colors.white,
  },
  textarea: { height: 90, paddingTop: Spacing.sm },
  truckInfo: { ...Typography.caption, color: Colors.textMuted, marginTop: Spacing.md, marginBottom: Spacing.lg },
  btnRow: { flexDirection: 'row', gap: Spacing.md },
  btn: { flex: 1, height: 52, borderRadius: BorderRadius.md, justifyContent: 'center', alignItems: 'center' },
  btnCancel: { backgroundColor: Colors.background, borderWidth: 1.5, borderColor: Colors.border },
  btnCancelText: { ...Typography.labelMedium, color: Colors.textSecondary },
  btnAccept: { backgroundColor: Colors.success, ...Shadows.button },
  btnAcceptText: { ...Typography.labelMedium, color: Colors.white, fontWeight: '700' },
});
