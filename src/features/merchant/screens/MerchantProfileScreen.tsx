/**
 * MerchantProfileScreen — Phase 3
 *
 * Displays the logged-in merchant's full profile, business details,
 * verification status, and account actions.
 *
 * Sections:
 *   Avatar + Name + Verification badge
 *   Business Info card
 *   Stats row (rating, completed jobs)
 *   Account Info card (phone, email, ID)
 *   Actions (Edit Profile, Change Password, Help, Logout)
 */

import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '@theme';
import { useAuthStore } from '@store/authStore';
import { authService } from '@api/authService';
import { VerificationStatus } from '@api/types';

// ─── Helpers ─────────────────────────────────────────────────

const STATUS_CONFIG: Record<
  VerificationStatus,
  { label: string; bg: string; text: string; dot: string }
> = {
  Verified:    { label: 'Verified',     bg: Colors.successLight, text: Colors.success,      dot: Colors.success      },
  Pending:     { label: 'Pending',      bg: Colors.warningLight, text: Colors.warning,       dot: Colors.warning      },
  UnderReview: { label: 'Under Review', bg: Colors.infoLight,    text: Colors.info,          dot: Colors.info         },
  Rejected:    { label: 'Rejected',     bg: Colors.errorLight,   text: Colors.error,         dot: Colors.error        },
};

// ─── Sub-Components ──────────────────────────────────────────

interface InfoRowProps {
  label: string;
  value: string;
}
const InfoRow: React.FC<InfoRowProps> = ({ label, value }) => (
  <View style={styles.infoRow}>
    <Text style={styles.infoLabel}>{label}</Text>
    <Text style={styles.infoValue} numberOfLines={1}>{value}</Text>
  </View>
);

interface StatBoxProps {
  label: string;
  value: string;
  accent: string;
}
const StatBox: React.FC<StatBoxProps> = ({ label, value, accent }) => (
  <View style={[styles.statBox, { borderTopColor: accent }]}>
    <Text style={[styles.statValue, { color: accent }]}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

interface ActionRowProps {
  icon: string;
  label: string;
  onPress: () => void;
  destructive?: boolean;
}
const ActionRow: React.FC<ActionRowProps> = ({ icon, label, onPress, destructive }) => (
  <TouchableOpacity style={styles.actionRow} onPress={onPress} activeOpacity={0.7}>
    <View style={[styles.actionIcon, destructive && styles.actionIconDestructive]}>
      <Text style={styles.actionIconText}>{icon}</Text>
    </View>
    <Text style={[styles.actionLabel, destructive && styles.actionLabelDestructive]}>
      {label}
    </Text>
    {!destructive && <Text style={styles.chevron}>›</Text>}
  </TouchableOpacity>
);

// ─── Main Screen ─────────────────────────────────────────────

export const MerchantProfileScreen: React.FC = () => {
  const { user, logout, updateUser } = useAuthStore();
  const [refreshing, setRefreshing] = useState(false);

  const avatarLetter = user?.fullName?.charAt(0).toUpperCase() ?? 'M';
  const statusCfg = STATUS_CONFIG[user?.verificationStatus ?? 'Pending'];

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const { data } = await authService.getMe();
      updateUser(data);
    } catch {
      // silently ignore — cached data stays
    } finally {
      setRefreshing(false);
    }
  }, [updateUser]);

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: logout },
    ]);
  };

  const ratingDisplay =
    user?.averageRating && user.averageRating > 0
      ? `${user.averageRating.toFixed(1)} ★`
      : '—';

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={Colors.primary}
            colors={[Colors.primary]}
          />
        }
      >
        {/* ── Header ─────────────────────────────────────── */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Profile</Text>
        </View>

        {/* ── Avatar + Identity ──────────────────────────── */}
        <View style={styles.heroCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarLetter}>{avatarLetter}</Text>
          </View>
          <Text style={styles.heroName}>{user?.fullName ?? '—'}</Text>
          <Text style={styles.heroRole}>Merchant Account</Text>

          {/* Verification badge */}
          <View style={[styles.badge, { backgroundColor: statusCfg.bg }]}>
            <View style={[styles.badgeDot, { backgroundColor: statusCfg.dot }]} />
            <Text style={[styles.badgeText, { color: statusCfg.text }]}>
              {statusCfg.label}
            </Text>
          </View>

          {user?.verificationStatus !== 'Verified' && (
            <Text style={styles.verifyHint}>
              Your account is under review. Verification unlocks all features.
            </Text>
          )}
        </View>

        {/* ── Stats Row ─────────────────────────────────── */}
        <View style={styles.statsRow}>
          <StatBox label="Avg. Rating" value={ratingDisplay} accent={Colors.accent} />
          <View style={styles.statDivider} />
          <StatBox label="Completed Jobs" value={String(user?.completedJobs ?? 0)} accent={Colors.primary} />
          <View style={styles.statDivider} />
          <StatBox
            label="Status"
            value={user?.isActive !== false ? 'Active' : 'Inactive'}
            accent={user?.isActive !== false ? Colors.success : Colors.error}
          />
        </View>

        {/* ── Business Info ─────────────────────────────── */}
        {(user?.businessName || user?.businessRegistrationNumber) && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Business Details</Text>
            {user?.businessName ? (
              <InfoRow label="Business Name" value={user.businessName} />
            ) : null}
            {user?.businessRegistrationNumber ? (
              <>
                <View style={styles.rowDivider} />
                <InfoRow label="Reg. Number" value={user.businessRegistrationNumber} />
              </>
            ) : null}
            {user?.currentCity ? (
              <>
                <View style={styles.rowDivider} />
                <InfoRow label="City" value={user.currentCity} />
              </>
            ) : null}
          </View>
        )}

        {/* ── Account Info ──────────────────────────────── */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Account Information</Text>
          <InfoRow label="Phone" value={user?.phoneNumber ?? '—'} />
          <View style={styles.rowDivider} />
          <InfoRow label="Email" value={user?.email ?? '—'} />
          <View style={styles.rowDivider} />
          <InfoRow
            label="Phone Verified"
            value={user?.isPhoneVerified ? '✓ Verified' : '✗ Not verified'}
          />
          <View style={styles.rowDivider} />
          <InfoRow
            label="Email Verified"
            value={user?.isEmailVerified ? '✓ Verified' : '✗ Not verified'}
          />
          {user?.createdAt ? (
            <>
              <View style={styles.rowDivider} />
              <InfoRow
                label="Member Since"
                value={new Date(user.createdAt).toLocaleDateString('en-GB', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              />
            </>
          ) : null}
        </View>

        {/* ── Actions ───────────────────────────────────── */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Account</Text>
          <ActionRow icon="✏️" label="Edit Profile" onPress={() => {}} />
          <View style={styles.rowDivider} />
          <ActionRow icon="🔒" label="Change Password" onPress={() => {}} />
          <View style={styles.rowDivider} />
          <ActionRow icon="❓" label="Help & Support" onPress={() => {}} />
          <View style={styles.rowDivider} />
          <ActionRow icon="📋" label="Terms & Privacy" onPress={() => {}} />
        </View>

        <View style={styles.card}>
          <ActionRow
            icon="🚪"
            label="Sign Out"
            onPress={handleLogout}
            destructive
          />
        </View>

        <Text style={styles.versionText}>Quickcrate Express © 2026</Text>
      </ScrollView>
    </SafeAreaView>
  );
};

// ─── Styles ──────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  content: { paddingBottom: Spacing['3xl'] ?? 48 },

  header: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.md,
  },
  headerTitle: { ...Typography.h2, color: Colors.textPrimary },

  heroCard: {
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.lg,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.xl,
    alignItems: 'center',
    ...Shadows.card,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  avatarLetter: { ...Typography.h1, color: Colors.white, fontSize: 32 },
  heroName: { ...Typography.h2, color: Colors.textPrimary, marginBottom: 4 },
  heroRole: { ...Typography.bodySmall, color: Colors.textSecondary, marginBottom: Spacing.md },

  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
    borderRadius: BorderRadius.full ?? 100,
    marginBottom: Spacing.sm,
  },
  badgeDot: { width: 7, height: 7, borderRadius: 4, marginRight: 6 },
  badgeText: { ...Typography.labelSmall ?? Typography.caption, fontWeight: '600', fontSize: 12 },

  verifyHint: {
    ...Typography.caption,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: Spacing.sm,
    lineHeight: 18,
  },

  statsRow: {
    flexDirection: 'row',
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.lg,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.lg,
    ...Shadows.card,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    borderTopWidth: 3,
    paddingTop: Spacing.sm,
    marginHorizontal: Spacing.sm,
    borderRadius: 2,
  },
  statValue: { ...Typography.h3 ?? Typography.h2, fontSize: 20, fontWeight: '700', marginBottom: 2 },
  statLabel: { ...Typography.caption, color: Colors.textSecondary, textAlign: 'center', fontSize: 11 },
  statDivider: { width: 1, backgroundColor: Colors.border },

  card: {
    marginHorizontal: Spacing.xl,
    marginBottom: Spacing.lg,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.xl,
    ...Shadows.card,
  },
  cardTitle: {
    ...Typography.labelMedium,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    fontSize: 11,
    marginBottom: Spacing.md,
  },

  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  infoLabel: { ...Typography.bodyMedium, color: Colors.textSecondary, flex: 1 },
  infoValue: { ...Typography.bodyMedium, color: Colors.textPrimary, fontWeight: '500', flex: 2, textAlign: 'right' },

  rowDivider: { height: 1, backgroundColor: Colors.borderLight },

  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
  },
  actionIcon: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.primaryPale,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  actionIconDestructive: { backgroundColor: Colors.errorLight },
  actionIconText: { fontSize: 16 },
  actionLabel: { ...Typography.bodyMedium, color: Colors.textPrimary, flex: 1, fontWeight: '500' },
  actionLabelDestructive: { color: Colors.error },
  chevron: { fontSize: 20, color: Colors.textMuted },

  versionText: {
    ...Typography.caption,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: Spacing.sm,
  },
});
