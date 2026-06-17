/**
 * MakePaymentScreen — Phase 4
 *
 * Initiates an M-Pesa STK Push via POST /merchant/loads/:id/payment,
 * then polls GET /merchant/loads/:id/payment/status every 5 seconds
 * for up to 60 seconds.
 *
 * States:
 *   idle       → phone input + Initiate button
 *   initiating → spinner while STK is being sent
 *   polling    → "Check your phone" message + spinner
 *   success    → green receipt card
 *   failed     → red error + retry button
 *   timeout    → yellow timeout + retry button
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '@theme';
import { merchantService } from '@api/merchantService';
import { PaymentStatusResponse } from '@api/types';
import { MerchantStackParamList } from '@navigation/types';
import { useAuthStore } from '@store/authStore';

type Props = NativeStackScreenProps<MerchantStackParamList, 'MakePayment'>;

type PaymentState = 'idle' | 'initiating' | 'polling' | 'success' | 'failed' | 'timeout';

const POLL_INTERVAL  = 5_000;   // 5 s
const MAX_POLLS      = 12;      // 60 s total

export const MakePaymentScreen: React.FC<Props> = ({ navigation, route }) => {
  const { loadId, amountKES, phoneNumber: prefilled, routeLabel, trackingCode, driverName, isCounterOffer, originalOfferKES } = route.params;
  const storeUser = useAuthStore(s => s.user);

  const defaultPhone = prefilled || storeUser?.phoneNumber || '';
  const [phone, setPhone]         = useState(defaultPhone);
  const [phoneError, setPhoneError] = useState('');
  const [payState, setPayState]   = useState<PaymentState>('idle');
  const [receipt, setReceipt]     = useState<PaymentStatusResponse | null>(null);
  const [pollCount, setPollCount] = useState(0);
  const pollRef  = useRef<ReturnType<typeof setInterval> | null>(null);
  const countRef = useRef(0);

  const stopPolling = () => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  };

  useEffect(() => () => stopPolling(), []);

  const validatePhone = (p: string): boolean => {
    const cleaned = p.replace(/\s/g, '');
    if (!/^(254|0)\d{9}$/.test(cleaned)) {
      setPhoneError('Enter a valid Safaricom number (e.g. 0712345678 or 254712345678)');
      return false;
    }
    setPhoneError('');
    return true;
  };

  const normalizePhone = (p: string): string => {
    const c = p.replace(/\s/g, '');
    if (c.startsWith('0')) return '254' + c.slice(1);
    return c;
  };

  const pollStatus = useCallback(() => {
    countRef.current += 1;
    setPollCount(countRef.current);

    merchantService.getPaymentStatus(loadId)
      .then(({ data }) => {
        if (data.status === 'Paid') {
          stopPolling();
          setReceipt(data);
          setPayState('success');
        } else if (data.status === 'Failed' || data.status === 'Cancelled') {
          stopPolling();
          setPayState('failed');
        } else if (countRef.current >= MAX_POLLS) {
          stopPolling();
          setPayState('timeout');
        }
        // else keep polling (Pending)
      })
      .catch(() => {
        if (countRef.current >= MAX_POLLS) {
          stopPolling();
          setPayState('timeout');
        }
      });
  }, [loadId]);

  const handleInitiate = async () => {
    if (!validatePhone(phone)) return;
    setPayState('initiating');
    try {
      await merchantService.initiatePayment(loadId, {
        phoneNumber: normalizePhone(phone),
      });
      setPayState('polling');
      countRef.current = 0;
      setPollCount(0);
      pollRef.current = setInterval(pollStatus, POLL_INTERVAL);
    } catch (err: any) {
      const msg = err?.response?.data?.message ?? 'Failed to initiate payment. Please try again.';
      Alert.alert('Payment Error', msg);
      setPayState('idle');
    }
  };

  const handleRetry = () => {
    stopPolling();
    countRef.current = 0;
    setPollCount(0);
    setPayState('idle');
  };

  return (
    <SafeAreaView style={styles.safe}>
      {/* Top bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} disabled={payState === 'polling' || payState === 'initiating'} activeOpacity={0.7}>
          <Text style={[styles.topBarBack, (payState === 'polling' || payState === 'initiating') && styles.topBarBackDisabled]}>
            ← Back
          </Text>
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>M-Pesa Payment</Text>
        <View style={{ width: 50 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">

        {/* ── Trip Summary ─────────────────────────────────── */}
        <View style={styles.tripSummaryCard}>
          <Text style={styles.tripSummaryHeading}>You are paying to confirm this trip</Text>
          {routeLabel && (
            <View style={styles.tripSummaryRow}>
              <Text style={styles.tripSummaryIcon}>📦</Text>
              <Text style={styles.tripSummaryText}>{routeLabel}</Text>
            </View>
          )}
          {trackingCode && (
            <View style={styles.tripSummaryRow}>
              <Text style={styles.tripSummaryIcon}>🔖</Text>
              <Text style={styles.tripSummaryText}>#{trackingCode}</Text>
            </View>
          )}
          {driverName && (
            <View style={styles.tripSummaryRow}>
              <Text style={styles.tripSummaryIcon}>🚛</Text>
              <Text style={styles.tripSummaryText}>Driver: {driverName}</Text>
            </View>
          )}
          {isCounterOffer && originalOfferKES != null && (
            <View style={styles.counterOfferNote}>
              <Text style={styles.counterOfferNoteText}>
                ⚠️  Driver counter-offered KES {amountKES.toLocaleString()} (your offer was KES {originalOfferKES.toLocaleString()})
              </Text>
            </View>
          )}
          <Text style={styles.tripSummaryFootnote}>
            Once payment is confirmed, the driver will be notified to start the trip.
          </Text>
        </View>

        {/* ── Amount Banner ────────────────────────────────── */}
        <View style={styles.amountBanner}>
          <Text style={styles.amountLabel}>Amount to Pay</Text>
          <Text style={styles.amountValue}>KES {amountKES.toLocaleString()}</Text>
          <Text style={styles.amountSub}>Paid securely via M-Pesa STK Push</Text>
        </View>

        {/* ── Idle / Input ─────────────────────────────────── */}
        {payState === 'idle' && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>📱  Payer Phone Number</Text>
            <Text style={styles.cardSub}>
              An STK push will be sent to this Safaricom number. Ensure it is M-Pesa enabled.
            </Text>
            <TextInput
              style={[styles.input, phoneError ? styles.inputError : undefined]}
              placeholder="0712 345 678"
              placeholderTextColor={Colors.textMuted}
              value={phone}
              onChangeText={v => {
                setPhone(v);
                if (phoneError) validatePhone(v);
              }}
              keyboardType="phone-pad"
              maxLength={15}
            />
            {phoneError ? <Text style={styles.errorText}>{phoneError}</Text> : null}

            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={handleInitiate}
              activeOpacity={0.85}
            >
              <Text style={styles.primaryBtnText}>Send STK Push →</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ── Initiating ──────────────────────────────────── */}
        {payState === 'initiating' && (
          <View style={[styles.card, styles.centeredCard]}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.stateTitle}>Sending STK Push…</Text>
            <Text style={styles.stateSub}>Connecting to M-Pesa. Please wait.</Text>
          </View>
        )}

        {/* ── Polling ─────────────────────────────────────── */}
        {payState === 'polling' && (
          <View style={[styles.card, styles.centeredCard]}>
            <Text style={styles.phoneEmoji}>📲</Text>
            <Text style={styles.stateTitle}>Check Your Phone</Text>
            <Text style={styles.stateSub}>
              Enter your M-Pesa PIN on <Text style={{ fontWeight: '700' }}>{normalizePhone(phone)}</Text> to complete the payment.
            </Text>
            <ActivityIndicator color={Colors.primary} style={{ marginTop: Spacing.base }} />
            <Text style={styles.pollCounter}>
              Checking status… ({pollCount}/{MAX_POLLS})
            </Text>
            <Text style={styles.pollHint}>Do not close this screen.</Text>
          </View>
        )}

        {/* ── Success ─────────────────────────────────────── */}
        {payState === 'success' && receipt && (
          <View style={[styles.card, styles.successCard]}>
            <Text style={styles.successIcon}>✅</Text>
            <Text style={styles.successTitle}>Payment Successful!</Text>
            <Text style={styles.successSub}>M-Pesa receipt: <Text style={styles.receiptCode}>{receipt.mpesaReceiptNumber}</Text></Text>
            <View style={styles.receiptRow}>
              <Text style={styles.receiptLabel}>Amount Paid</Text>
              <Text style={styles.receiptValue}>KES {receipt.amountKES.toLocaleString()}</Text>
            </View>
            <View style={styles.receiptRow}>
              <Text style={styles.receiptLabel}>Phone</Text>
              <Text style={styles.receiptValue}>{receipt.phoneNumber}</Text>
            </View>
            {receipt.paidAt && (
              <View style={styles.receiptRow}>
                <Text style={styles.receiptLabel}>Paid At</Text>
                <Text style={styles.receiptValue}>{new Date(receipt.paidAt).toLocaleString('en-GB')}</Text>
              </View>
            )}
            <TouchableOpacity
              style={[styles.primaryBtn, { marginTop: Spacing.xl, backgroundColor: Colors.success }]}
              onPress={() =>
                navigation.replace('TrackLoad', { loadId, trackingCode: trackingCode ?? '' })
              }
              activeOpacity={0.85}
            >
              <Text style={styles.primaryBtnText}>Track My Load →</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.outlineBtn, { marginTop: Spacing.sm, alignSelf: 'stretch' }]}
              onPress={() => navigation.goBack()}
              activeOpacity={0.7}
            >
              <Text style={styles.outlineBtnText}>← Back to Load</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ── Failed ──────────────────────────────────────── */}
        {payState === 'failed' && (
          <View style={[styles.card, styles.failedCard]}>
            <Text style={styles.failedIcon}>❌</Text>
            <Text style={styles.failedTitle}>Payment Failed</Text>
            <Text style={styles.failedSub}>
              The transaction was declined or cancelled. Please check your M-Pesa PIN and balance, then try again.
            </Text>
            <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: Colors.error }]} onPress={handleRetry} activeOpacity={0.85}>
              <Text style={styles.primaryBtnText}>Try Again</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ── Timeout ─────────────────────────────────────── */}
        {payState === 'timeout' && (
          <View style={[styles.card, styles.centeredCard]}>
            <Text style={styles.phoneEmoji}>⏱️</Text>
            <Text style={styles.stateTitle}>Payment Timed Out</Text>
            <Text style={styles.stateSub}>
              We could not confirm your payment within 60 seconds. If you completed the transaction, your load will update automatically. Otherwise, try again.
            </Text>
            <View style={styles.timeoutBtnRow}>
              <TouchableOpacity style={[styles.outlineBtn]} onPress={() => navigation.goBack()} activeOpacity={0.7}>
                <Text style={styles.outlineBtnText}>Back to Load</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.primaryBtn, { flex: 1 }]} onPress={handleRetry} activeOpacity={0.85}>
                <Text style={styles.primaryBtnText}>Try Again</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Info box */}
        <View style={styles.infoBox}>
          <Text style={styles.infoBoxText}>
            🔒 Payments are processed by Safaricom M-Pesa. Quickcrate Express does not store your PIN.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

// ─── Styles ─────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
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
  topBarBackDisabled: { color: Colors.textMuted },
  topBarTitle: { ...Typography.h3 ?? Typography.h2, color: Colors.textPrimary, flex: 1, textAlign: 'center', fontSize: 16 },

  content: { padding: Spacing.base, paddingBottom: 40 },

  amountBanner: {
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.lg,
    padding: Spacing.xl,
    alignItems: 'center',
    marginBottom: Spacing.base,
    ...Shadows.card,
  },
  amountLabel: { ...Typography.labelMedium, color: Colors.white + 'BB', marginBottom: 4 },
  amountValue: { ...Typography.displayMedium ?? Typography.h1, color: Colors.white, fontSize: 36, fontWeight: '700' },
  amountSub: { ...Typography.caption, color: Colors.white + 'AA', marginTop: 6 },

  card: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.base,
    marginBottom: Spacing.md,
    ...Shadows.card,
  },
  centeredCard: { alignItems: 'center', paddingVertical: Spacing.xl },
  successCard: { alignItems: 'center', paddingVertical: Spacing.xl, borderTopWidth: 4, borderTopColor: Colors.success },
  failedCard:  { alignItems: 'center', paddingVertical: Spacing.xl, borderTopWidth: 4, borderTopColor: Colors.error },

  cardTitle: { ...Typography.labelMedium, color: Colors.textPrimary, fontWeight: '700', marginBottom: Spacing.sm },
  cardSub: { ...Typography.bodySmall, color: Colors.textSecondary, marginBottom: Spacing.base, lineHeight: 20 },

  input: {
    height: 52,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    ...Typography.bodyMedium,
    color: Colors.textPrimary,
    backgroundColor: Colors.white,
    fontSize: 18,
    letterSpacing: 1,
    marginBottom: Spacing.md,
  },
  inputError: { borderColor: Colors.error },
  errorText: { ...Typography.caption, color: Colors.error, marginBottom: Spacing.md },

  primaryBtn: {
    height: 52,
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadows.button,
    alignSelf: 'stretch',
  },
  primaryBtnText: { ...Typography.labelMedium, color: Colors.white, fontWeight: '700' },

  phoneEmoji: { fontSize: 52, marginBottom: Spacing.base },
  stateTitle: { ...Typography.h2, color: Colors.textPrimary, marginBottom: Spacing.sm, textAlign: 'center' },
  stateSub: { ...Typography.bodyMedium, color: Colors.textSecondary, textAlign: 'center', lineHeight: 22 },
  pollCounter: { ...Typography.caption, color: Colors.textMuted, marginTop: Spacing.md },
  pollHint: { ...Typography.caption, color: Colors.warning, fontWeight: '600', marginTop: 4 },

  successIcon: { fontSize: 56, marginBottom: Spacing.base },
  successTitle: { ...Typography.h2, color: Colors.success, marginBottom: Spacing.sm },
  successSub: { ...Typography.bodyMedium, color: Colors.textSecondary, textAlign: 'center', marginBottom: Spacing.base },
  receiptCode: { fontWeight: '700', color: Colors.textPrimary },
  receiptRow: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', paddingVertical: Spacing.xs },
  receiptLabel: { ...Typography.bodySmall, color: Colors.textMuted },
  receiptValue: { ...Typography.bodyMedium, color: Colors.textPrimary, fontWeight: '600' },

  failedIcon: { fontSize: 52, marginBottom: Spacing.base },
  failedTitle: { ...Typography.h2, color: Colors.error, marginBottom: Spacing.sm },
  failedSub: { ...Typography.bodyMedium, color: Colors.textSecondary, textAlign: 'center', lineHeight: 22, marginBottom: Spacing.xl },

  timeoutBtnRow: { flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.xl, width: '100%' },
  outlineBtn: {
    height: 52,
    paddingHorizontal: Spacing.base,
    borderRadius: BorderRadius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  outlineBtnText: { ...Typography.labelMedium, color: Colors.textSecondary },

  infoBox: {
    backgroundColor: Colors.infoLight,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginTop: Spacing.sm,
  },
  infoBoxText: { ...Typography.caption, color: Colors.info, lineHeight: 18, textAlign: 'center' },

  // Trip summary card
  tripSummaryCard: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    padding: Spacing.base,
    marginBottom: Spacing.base,
    borderLeftWidth: 4,
    borderLeftColor: Colors.primary,
    ...Shadows.card,
  },
  tripSummaryHeading: { ...Typography.labelLarge, color: Colors.textPrimary, fontWeight: '700', marginBottom: Spacing.sm },
  tripSummaryRow:     { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  tripSummaryIcon:    { fontSize: 16, width: 22 },
  tripSummaryText:    { ...Typography.bodyMedium, color: Colors.textPrimary, flex: 1 },
  tripSummaryFootnote:{ ...Typography.bodySmall, color: Colors.textSecondary, marginTop: Spacing.sm, lineHeight: 18 },
  counterOfferNote: {
    backgroundColor: '#FEF3C7',
    borderRadius: BorderRadius.sm,
    padding: Spacing.sm,
    marginVertical: 6,
  },
  counterOfferNoteText: { ...Typography.caption, color: '#92400E', lineHeight: 18 },
});
